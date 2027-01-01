"""Secure upload handling, magic-byte validation, isolation, and cleanup."""

from __future__ import annotations

import logging
import os
import re
import uuid
from dataclasses import dataclass
from pathlib import Path

import filetype
from fastapi import HTTPException, UploadFile, status

from app.config import ALLOWED_MEDIA, MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, UPLOAD_DIR

logger = logging.getLogger("verifyx.security")

_SAFE_NAME_RE = re.compile(r"[^A-Za-z0-9._ -]+")


@dataclass
class ValidatedUpload:
    display_name: str
    stored_path: Path
    extension: str
    mime_type: str
    size_bytes: int


def sanitize_filename(filename: str | None) -> str:
    """Return a clean display filename stripped of path traversal and control bytes."""
    base = Path(filename or "evidence_file").name
    cleaned = _SAFE_NAME_RE.sub("_", base).strip(". ")
    if not cleaned:
        cleaned = "evidence_file"
    return cleaned[:160]


def _is_mpeg_ts(header: bytes) -> bool:
    """Detect 188-byte MPEG-TS or 192-byte M2TS transport stream packet sync bytes (0x47)."""
    if len(header) >= 189 and header[0] == 0x47 and header[188] == 0x47:
        return True
    if len(header) >= 197 and header[4] == 0x47 and header[196] == 0x47:
        return True
    return False


_MAGIC_MIME_OVERRIDES: dict[tuple[str, str], str] = {
    (".mov", "video/mp4"): "video/quicktime",
    (".m4a", "video/mp4"): "audio/mp4",
    (".m4v", "video/mp4"): "video/x-m4v",
    (".3gp", "video/mp4"): "video/3gpp",
    (".wma", "video/x-ms-wmv"): "audio/x-ms-wma",
    (".mka", "video/x-matroska"): "audio/x-matroska",
}


def _inspect_magic_mime(header: bytes, extension: str) -> str | None:
    """Detect real MIME type from magic bytes with explicit container checks."""
    if extension == ".pdf":
        return "application/pdf" if header.lstrip().startswith(b"%PDF-") else None

    kind = filetype.guess(header)
    if kind:
        return _MAGIC_MIME_OVERRIDES.get((extension, kind.mime), kind.mime)

    # Fallback checks for streams/containers without high-level filetype rules
    if extension == ".mp3" and len(header) >= 2:
        if header.startswith(b"ID3") or (header[0] == 0xFF and (header[1] & 0xE0) == 0xE0):
            return "audio/mpeg"
    if extension == ".aac" and len(header) >= 2:
        if header[0] == 0xFF and (header[1] & 0xF6) == 0xF0:
            return "audio/aac"
    if extension == ".flac" and header.startswith(b"fLaC"):
        return "audio/flac"
    if extension in {".ogg", ".opus"} and header.startswith(b"OggS"):
        return "audio/ogg"
    if extension == ".amr" and header.startswith((b"#!AMR\n", b"#!AMR-WB\n")):
        return "audio/amr"
    if extension in {".aiff", ".aif"} and len(header) >= 12 and header[:4] == b"FORM":
        if header[8:12] in {b"AIFF", b"AIFC"}:
            return "audio/x-aiff"
    if extension == ".flv" and header.startswith(b"FLV\x01"):
        return "video/x-flv"
    if extension in {".wmv", ".wma"} and header.startswith(
        b"\x30\x26\xb2\x75\x8e\x66\xcf\x11\xa6\xd9\x00\xaa\x00\x62\xce\x6c"
    ):
        return "audio/x-ms-wma" if extension == ".wma" else "video/x-ms-wmv"
    if extension in {".mkv", ".mka", ".webm"} and header.startswith(b"\x1a\x45\xdf\xa3"):
        if extension == ".webm":
            return "video/webm"
        return "audio/x-matroska" if extension == ".mka" else "video/x-matroska"
    if extension in {".ts", ".mts", ".m2ts"} and _is_mpeg_ts(header):
        return "video/mp2t"
    if extension in {".mpg", ".mpeg", ".vob"} and len(header) >= 4:
        if header[:4] in {b"\x00\x00\x01\xba", b"\x00\x00\x01\xb3"}:
            return "video/mpeg"
    if len(header) >= 12 and header[:4] == b"RIFF":
        if header[8:12] == b"WAVE" and extension == ".wav":
            return "audio/wav"
        if header[8:12] == b"AVI " and extension == ".avi":
            return "video/x-msvideo"
    if len(header) >= 12 and header[4:8] == b"ftyp" and extension in {".mp4", ".m4a", ".mov", ".m4v", ".3gp"}:
        brand = header[8:12]
        if brand == b"qt  " or extension == ".mov":
            return "video/quicktime"
        if extension == ".m4a" or brand.startswith(b"M4A"):
            return "audio/mp4"
        if extension == ".m4v" or brand.startswith(b"M4V"):
            return "video/x-m4v"
        if extension == ".3gp" or brand.startswith(b"3gp"):
            return "video/3gpp"
        return "video/mp4"
    return None


async def validate_and_store_upload(
    upload: UploadFile,
    *,
    expected_category: str,
    user_id: str,
) -> ValidatedUpload:
    """Validate extension, size limit, and magic bytes while storing into isolated user directory."""
    if expected_category not in ALLOWED_MEDIA:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported verification category: {expected_category}",
        )

    display_name = sanitize_filename(upload.filename)
    extension = Path(display_name).suffix.lower()
    allowed = ALLOWED_MEDIA[expected_category]

    if extension not in allowed["extensions"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Unsupported file extension '{extension or 'none'}' for {expected_category} analysis. "
                f"Allowed formats: {', '.join(sorted(allowed['extensions']))}"
            ),
        )

    user_dir = (UPLOAD_DIR / user_id).resolve()
    user_dir.mkdir(parents=True, exist_ok=True)
    target_path = (user_dir / f"{uuid.uuid4().hex}{extension}").resolve()
    if not str(target_path).startswith(str(user_dir)):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid file path.")

    total_bytes = 0
    header_bytes = bytearray()

    try:
        with target_path.open("wb") as out_fp:
            while True:
                chunk = await upload.read(262144)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > MAX_UPLOAD_BYTES:
                    status_413 = getattr(
                        status,
                        "HTTP_413_CONTENT_TOO_LARGE",
                        413,
                    )
                    raise HTTPException(
                        status_code=status_413,
                        detail=f"File exceeds maximum allowed size of {MAX_UPLOAD_MB} MB.",
                    )
                if len(header_bytes) < 4096:
                    need = 4096 - len(header_bytes)
                    header_bytes.extend(chunk[:need])
                out_fp.write(chunk)
    except HTTPException:
        cleanup_file(target_path)
        raise
    except Exception as exc:
        cleanup_file(target_path)
        logger.exception("Failed storing uploaded file safely")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process uploaded file securely.",
        ) from exc
    finally:
        await upload.close()

    if total_bytes == 0:
        cleanup_file(target_path)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty (0 bytes).",
        )

    detected_mime = _inspect_magic_mime(bytes(header_bytes), extension)
    if not detected_mime or detected_mime not in allowed["mimes"]:
        cleanup_file(target_path)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"File content signature mismatch. Detected MIME '{detected_mime or 'unknown'}' "
                f"is not valid for {expected_category} ({extension})."
            ),
        )

    # Privacy-conscious log: do not log raw file contents or sensitive metadata
    logger.info(
        "Validated upload category=%s ext=%s size=%d mime=%s",
        expected_category,
        extension,
        total_bytes,
        detected_mime,
    )

    return ValidatedUpload(
        display_name=display_name,
        stored_path=target_path,
        extension=extension,
        mime_type=detected_mime,
        size_bytes=total_bytes,
    )


def cleanup_file(path: str | Path | None) -> None:
    """Safely remove an isolated file if it exists."""
    if not path:
        return
    try:
        p = Path(path)
        if p.is_file():
            os.remove(p)
    except OSError:
        logger.warning("Could not delete temporary/isolated file cleanly")
