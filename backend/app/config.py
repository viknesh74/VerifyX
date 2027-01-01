"""Centralized configuration for VerifyX backend services."""

from __future__ import annotations

import os
import secrets
import shutil
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent

load_dotenv(PROJECT_ROOT / ".env")
load_dotenv(BACKEND_DIR / ".env")

MODELS_DIR = Path(os.getenv("VERIFYX_MODELS_DIR", str(PROJECT_ROOT / "models"))).resolve()
HF_CACHE_DIR = MODELS_DIR / "hf_cache"
HF_CACHE_DIR.mkdir(parents=True, exist_ok=True)
os.environ.setdefault("HF_HOME", str(HF_CACHE_DIR))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

UPLOAD_DIR = Path(os.getenv("VERIFYX_UPLOAD_DIR", str(BACKEND_DIR / "uploads"))).resolve()
REPORT_DIR = Path(os.getenv("VERIFYX_REPORT_DIR", str(BACKEND_DIR / "reports"))).resolve()
TEMP_DIR = UPLOAD_DIR / "_tmp"
TOOLS_DIR = BACKEND_DIR / "tools"

for _d in (UPLOAD_DIR, REPORT_DIR, TEMP_DIR, TOOLS_DIR):
    _d.mkdir(parents=True, exist_ok=True)

DB_PATH = Path(os.getenv("VERIFYX_DB_PATH", str(BACKEND_DIR / "verifyx.db"))).resolve()

APP_NAME = os.getenv("VERIFYX_APP_NAME", "VerifyX")
APP_ENV = os.getenv("VERIFYX_ENV", "development")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("VERIFYX_ACCESS_TOKEN_EXPIRE_MINUTES", "720"))
MAX_UPLOAD_MB = int(os.getenv("VERIFYX_MAX_UPLOAD_MB", "50"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024


def _load_or_create_secret() -> str:
    env_secret = os.getenv("VERIFYX_SECRET_KEY", "").strip()
    if env_secret and env_secret != "replace-with-a-long-random-hex-secret-in-production":
        return env_secret
    secret_file = BACKEND_DIR / ".verifyx_secret"
    if secret_file.exists():
        stored = secret_file.read_text(encoding="utf-8").strip()
        if len(stored) >= 32:
            return stored
    generated = secrets.token_hex(32)
    secret_file.write_text(generated, encoding="utf-8")
    return generated


SECRET_KEY = _load_or_create_secret()

# Pretrained Hugging Face Model Identifiers (Publicly Available, Verified)
IMAGE_MODEL_ID = os.getenv(
    "VERIFYX_IMAGE_MODEL_ID", "buildborderless/CommunityForensics-DeepfakeDet-ViT"
)
IMAGE_SWIN_MODEL_ID = os.getenv(
    "VERIFYX_IMAGE_SWIN_MODEL_ID", "Smogy/SMOGY-Ai-images-detector"
)
FACE_MODEL_ID = os.getenv(
    "VERIFYX_FACE_MODEL_ID", "Fealtyy/deepfake-detector-efficientnet-b4"
)
AUDIO_MODEL_ID = os.getenv(
    "VERIFYX_AUDIO_MODEL_ID", "MelodyMachine/Deepfake-audio-detection-V2"
)
OFFLINE_MODELS = os.getenv("VERIFYX_OFFLINE_MODELS", "false").lower() == "true"

# Shared VLC / FFmpeg-supported container & audio extensions per Verification Module
VIDEO_CONTAINER_EXTENSIONS: set[str] = {
    ".mp4",
    ".mov",
    ".avi",
    ".mkv",
    ".webm",
    ".flv",
    ".wmv",
    ".ts",
    ".mts",
    ".m2ts",
    ".mpg",
    ".mpeg",
    ".vob",
    ".3gp",
    ".m4v",
}

AUDIO_ONLY_EXTENSIONS: set[str] = {
    ".wav",
    ".mp3",
    ".m4a",
    ".aac",
    ".ogg",
    ".opus",
    ".flac",
    ".wma",
    ".aiff",
    ".aif",
    ".amr",
    ".mka",
}

_VIDEO_MIMES: set[str] = {
    "video/mp4",
    "video/quicktime",
    "video/x-msvideo",
    "video/avi",
    "video/x-matroska",
    "video/webm",
    "video/x-flv",
    "video/x-ms-wmv",
    "video/mp2t",
    "video/mpeg",
    "video/3gpp",
    "video/x-m4v",
}

_AUDIO_MIMES: set[str] = {
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/mpeg",
    "audio/mp3",
    "audio/x-mpeg",
    "audio/mp4",
    "audio/x-m4a",
    "audio/aac",
    "audio/x-aac",
    "audio/aacp",
    "audio/ogg",
    "application/ogg",
    "audio/opus",
    "audio/flac",
    "audio/x-flac",
    "audio/x-ms-wma",
    "audio/wma",
    "audio/x-aiff",
    "audio/aiff",
    "audio/amr",
    "audio/webm",
    "audio/x-matroska",
}

# Allowed File Extensions & MIME Types per Verification Module
ALLOWED_MEDIA: dict[str, dict[str, set[str]]] = {
    "image": {
        "extensions": {".jpg", ".jpeg", ".png", ".webp"},
        "mimes": {"image/jpeg", "image/png", "image/webp"},
    },
    "video": {
        "extensions": VIDEO_CONTAINER_EXTENSIONS,
        "mimes": _VIDEO_MIMES | {"application/octet-stream"},
    },
    "audio": {
        "extensions": AUDIO_ONLY_EXTENSIONS | VIDEO_CONTAINER_EXTENSIONS,
        "mimes": _AUDIO_MIMES | _VIDEO_MIMES,
    },
    "document": {
        "extensions": {".pdf", ".jpg", ".jpeg", ".png"},
        "mimes": {"application/pdf", "image/jpeg", "image/png"},
    },
}


def resolve_tesseract_cmd() -> str | None:
    """Locate Tesseract OCR binary across environment overrides and standard paths."""
    candidates = [
        os.getenv("TESSERACT_CMD", "").strip(),
        shutil.which("tesseract") or "",
        str(TOOLS_DIR / "tesseract" / "tesseract.exe"),
        str(TOOLS_DIR / "tesseract" / "Library" / "bin" / "tesseract.exe"),
        os.path.expandvars(r"%LOCALAPPDATA%\Programs\Tesseract-OCR\tesseract.exe"),
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ]
    for path in candidates:
        if path and Path(path).is_file():
            return path
    return None
