"""Metadata extraction service across image, video, audio, and document evidence."""

from __future__ import annotations

import logging
import re
from pathlib import Path
from typing import Any

import cv2
import exifread
import pymupdf as fitz
import soundfile as sf
from PIL import Image
from pypdf import PdfReader

logger = logging.getLogger("verifyx.metadata")

_AI_SOFTWARE_MARKERS = (
    "midjourney",
    "stable diffusion",
    "automatic1111",
    "comfyui",
    "dall-e",
    "dall·e",
    "adobe firefly",
    "firefly",
    "imagen",
    "ideogram",
    "leonardo.ai",
    "flux",
    "runway",
    "sora",
    "kling",
    "elevenlabs",
    "openai",
    "invokeai",
    "novelai",
    "bing image creator",
)


def _find_ai_software_markers(text: str) -> list[str]:
    lowered = text.lower()
    return [marker for marker in _AI_SOFTWARE_MARKERS if marker in lowered]


def extract_image_metadata(file_path: Path) -> dict[str, Any]:
    """Extract resolution, EXIF tags, PNG text chunks, XMP strings, and software markers."""
    meta: dict[str, Any] = {
        "format": None,
        "mode": None,
        "width": None,
        "height": None,
        "has_exif": False,
        "has_icc_profile": False,
        "camera_make": None,
        "camera_model": None,
        "software": None,
        "datetime_original": None,
        "gps_present": False,
        "png_text_keys": [],
        "ai_software_markers": [],
        "exif_sample": {},
    }

    try:
        with Image.open(file_path) as img:
            meta["format"] = img.format
            meta["mode"] = img.mode
            meta["width"], meta["height"] = img.size
            meta["has_icc_profile"] = "icc_profile" in img.info

            info_blobs: list[str] = []
            if img.info:
                png_keys = [
                    str(k) for k in img.info.keys() if k not in {"icc_profile", "exif", "XML:com.adobe.xmp"}
                ]
                meta["png_text_keys"] = png_keys[:20]
                for k in png_keys:
                    val = img.info.get(k)
                    if isinstance(val, (str, bytes)):
                        txt = val.decode("utf-8", errors="ignore") if isinstance(val, bytes) else val
                        info_blobs.append(f"{k}: {txt[:500]}")
                xmp = img.info.get("XML:com.adobe.xmp") or img.info.get("xmp")
                if xmp:
                    xmp_str = xmp.decode("utf-8", errors="ignore") if isinstance(xmp, bytes) else str(xmp)
                    info_blobs.append(xmp_str[:2000])
                    meta["has_xmp"] = True

            exif = img.getexif()
            if exif and len(exif) > 0:
                meta["has_exif"] = True

    except Exception as exc:
        meta["extraction_warning"] = f"PIL metadata partial error: {exc}"
        info_blobs = []

    try:
        with file_path.open("rb") as fp:
            tags = exifread.process_file(fp, details=False)
        if tags:
            meta["has_exif"] = True
            sample: dict[str, str] = {}
            for k, v in tags.items():
                val_str = str(v).strip()
                if k == "Image Make":
                    meta["camera_make"] = val_str
                elif k == "Image Model":
                    meta["camera_model"] = val_str
                elif k == "Image Software":
                    meta["software"] = val_str
                elif k == "EXIF DateTimeOriginal":
                    meta["datetime_original"] = val_str
                elif k.startswith("GPS "):
                    meta["gps_present"] = True
                if len(sample) < 20 and not k.startswith("JPEGThumbnail"):
                    sample[k] = val_str[:140]
            meta["exif_sample"] = sample
            info_blobs.append(" ".join(sample.values()))
    except Exception as exc:
        logger.debug("ExifRead skipped/failed: %s", exc)

    # Also scan raw file header/metadata chunks up to 256 KB for XMP/IPTC/AI software tags
    try:
        raw_head = file_path.read_bytes()[:262144].decode("latin-1", errors="ignore")
        info_blobs.append(raw_head)
    except Exception:
        pass

    combined_text = "\n".join(info_blobs)
    meta["ai_software_markers"] = sorted(set(_find_ai_software_markers(combined_text)))
    return meta


def extract_video_metadata(file_path: Path) -> dict[str, Any]:
    """Extract container specs (duration, fps, resolution, frame count, codec) via OpenCV."""
    meta: dict[str, Any] = {
        "width": None,
        "height": None,
        "fps": None,
        "frame_count": None,
        "duration_seconds": None,
        "fourcc_codec": None,
        "container_extension": file_path.suffix.lower(),
    }
    cap = cv2.VideoCapture(str(file_path))
    try:
        if cap.isOpened():
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
            fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
            frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
            fourcc_int = int(cap.get(cv2.CAP_PROP_FOURCC) or 0)
            fourcc = "".join(
                chr((fourcc_int >> (8 * i)) & 0xFF) for i in range(4)
            ).strip("\x00 ")
            duration = round(frame_count / fps, 3) if fps > 0 and frame_count > 0 else None
            meta.update(
                {
                    "width": width or None,
                    "height": height or None,
                    "fps": round(fps, 3) if fps > 0 else None,
                    "frame_count": frame_count or None,
                    "duration_seconds": duration,
                    "fourcc_codec": fourcc or None,
                }
            )
    finally:
        cap.release()
    return meta


def extract_audio_metadata(file_path: Path) -> dict[str, Any]:
    """Extract audio stream metadata including sample rate, channels, duration, and ID3/RIFF tags."""
    meta: dict[str, Any] = {
        "sample_rate": None,
        "channels": None,
        "frames": None,
        "duration_seconds": None,
        "format": None,
        "subtype": None,
        "ai_software_markers": [],
    }
    try:
        info = sf.info(str(file_path))
        meta.update(
            {
                "sample_rate": info.samplerate,
                "channels": info.channels,
                "frames": info.frames,
                "duration_seconds": round(float(info.duration), 3),
                "format": info.format,
                "subtype": info.subtype,
            }
        )
    except Exception as exc:
        meta["extraction_warning"] = f"SoundFile metadata fallback required: {exc}"

    try:
        head = file_path.read_bytes()[:131072].decode("latin-1", errors="ignore")
        meta["ai_software_markers"] = sorted(set(_find_ai_software_markers(head)))
    except Exception:
        pass
    return meta


def extract_document_metadata(file_path: Path) -> dict[str, Any]:
    """Extract PDF metadata, revision count, active scripts, fonts, or image-document EXIF."""
    ext = file_path.suffix.lower()
    if ext != ".pdf":
        img_meta = extract_image_metadata(file_path)
        img_meta["document_mode"] = "raster_image"
        return img_meta

    meta: dict[str, Any] = {
        "document_mode": "pdf",
        "page_count": 0,
        "pdf_version": None,
        "title": None,
        "author": None,
        "subject": None,
        "creator": None,
        "producer": None,
        "creation_date": None,
        "modification_date": None,
        "is_encrypted": False,
        "revision_eof_count": 0,
        "has_javascript": False,
        "has_embedded_files": False,
        "has_signature_fields": False,
        "fonts_detected": [],
        "ai_software_markers": [],
    }

    try:
        raw_bytes = file_path.read_bytes()
        meta["revision_eof_count"] = len(re.findall(rb"%%EOF", raw_bytes))
        raw_text_scan = raw_bytes[:524288].decode("latin-1", errors="ignore")
        meta["has_javascript"] = bool(
            re.search(rb"/JavaScript\b|/JS\b", raw_bytes)
        )
        meta["has_embedded_files"] = bool(re.search(rb"/EmbeddedFiles\b", raw_bytes))
        ver_match = re.match(rb"%PDF-(\d\.\d)", raw_bytes[:32])
        if ver_match:
            meta["pdf_version"] = ver_match.group(1).decode("ascii", errors="ignore")
    except Exception:
        raw_text_scan = ""

    try:
        with fitz.open(str(file_path)) as doc:
            meta["page_count"] = doc.page_count
            meta["is_encrypted"] = bool(doc.is_encrypted)
            doc_meta = doc.metadata or {}
            meta["title"] = doc_meta.get("title") or None
            meta["author"] = doc_meta.get("author") or None
            meta["subject"] = doc_meta.get("subject") or None
            meta["creator"] = doc_meta.get("creator") or None
            meta["producer"] = doc_meta.get("producer") or None
            meta["creation_date"] = doc_meta.get("creationDate") or None
            meta["modification_date"] = doc_meta.get("modDate") or None

            fonts: set[str] = set()
            for page_idx in range(min(doc.page_count, 5)):
                for font in doc.get_page_fonts(page_idx):
                    if len(font) > 3 and font[3]:
                        fonts.add(str(font[3]))
            meta["fonts_detected"] = sorted(fonts)[:25]
    except Exception as exc:
        meta["extraction_warning"] = f"PyMuPDF inspection warning: {exc}"

    try:
        reader = PdfReader(str(file_path))
        fields = reader.get_fields() or {}
        sig_fields = [
            name for name, f in fields.items() if str(f.get("/FT")) == "/Sig"
        ]
        meta["has_signature_fields"] = len(sig_fields) > 0
        meta["signature_field_names"] = sig_fields
    except Exception:
        pass

    combined = " ".join(
        str(x)
        for x in [
            meta.get("creator") or "",
            meta.get("producer") or "",
            meta.get("author") or "",
            raw_text_scan[:8000],
        ]
    )
    meta["ai_software_markers"] = sorted(set(_find_ai_software_markers(combined)))
    return meta
