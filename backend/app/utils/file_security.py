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


def _inspect_magic_mime(header: bytes, extension: str) -> str | None:
    """Detect real MIME type from magic bytes with explicit container checks."""
    if extension == ".pdf":
        if header.lstrip().startswith(b"%PDF-"):
            return "application/pdf"
        return None

    kind = filetype.guess(header)
    if kind:
        if extension == ".mov" and kind.mime == "video/mp4":
            return "video/quicktime"
        if extension == ".m4a" and kind.mime in {"video/mp4", "audio/mp4"}:
            return "audio/mp4"
        return kind.mime

    # Fallback check for raw MP3 / AAC frames without container wrapper
    if extension == ".mp3" and len(header) >= 2:
        if header.startswith(b"ID3") or (header[0] == 0xFF and (header[1] & 0xE0) == 0xE0):
            return "audio/mpeg"
    if extension == ".aac" and len(header) >= 2:
        if header[0] == 0xFF and (header[1] & 0xF6) == 0xF0:
            return "audio/aac"
    if extension == ".flac" and header.startswith(b"fLaC"):
        return "audio/flac"
    if extension == ".ogg" and header.startswith(b"OggS"):
        return "audio/ogg"
    # Fallback check for RIFF WAVE / AVI
    if len(header) >= 12 and header[:4] == b"RIFF":
        if header[8:12] == b"WAVE" and extension == ".wav":
            return "audio/wav"
        if header[8:12] == b"AVI " and extension == ".avi":
            return "video/x-msvideo"
    # Fallback check for ISO BMFF ftyp box (MP4 / M4A / MOV)
    if len(header) >= 12 and header[4:8] == b"ftyp" and extension in {".mp4", ".m4a", ".mov"}:
        brand = header[8:12]
        if brand == b"qt  " or extension == ".mov":
            return "video/quicktime"
        if extension == ".m4a" or brand.startswith(b"M4A"):
            return "audio/mp4"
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
