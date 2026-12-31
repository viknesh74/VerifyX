# VERIFYX — AI-Powered Digital Content Authenticity & Deepfake Forensics

> **"Trust What You See. Verify What You Share."**
> Developed for the **Dubai Police DeepfakeX Challenge**.

VerifyX is a full-stack digital forensics and content authenticity platform designed to help law enforcement investigators, cybercrime units, journalists, and organizations detect AI-generated/manipulated media and verify cryptographic content provenance.

---

## Architecture Overview

```text
dubai/ (VerifyX Workspace)
├── frontend/                  # React 18 + Vite + TypeScript + Tailwind CSS + Framer Motion + Recharts
│   └── src/
│       ├── components/        # ForensicDropzone, AnalysisReportView, StatusBadge, ProtectedRoute, Logo
│       ├── layouts/           # DashboardLayout with forensic console sidebar & engine telemetry
│       ├── pages/             # Landing, Login/Register, Overview, Image, Video, Audio, Document, History, Reports, Settings
│       ├── hooks/             # AuthContext (JWT session state)
│       ├── services/          # Authenticated REST client & PDF report downloader
│       └── types/             # Strict TypeScript interfaces matching FastAPI schemas
├── backend/                   # FastAPI + Pydantic v2 + SQLite + PyTorch/Transformers/OpenCV/Librosa
│   ├── app/
│   │   ├── api/routes.py      # REST endpoints (/api/analyze/*, /api/verify/document, /api/analysis/*, /api/report/*, /api/dashboard/statistics, /api/health)
│   │   ├── detectors/         # AI/ML model registry & image, video, audio, document forensic engines
│   │   ├── models/            # SQLite schema & WAL-mode data access layer
│   │   ├── schemas/           # Pydantic validation & public response models
│   │   ├── services/          # Auth (bcrypt + JWT), Metadata, Integrity (SHA-256/C2PA/PDF sigs), Assessment, ReportLab PDF export
│   │   └── utils/             # Magic-byte validation, size limits, isolated storage & cleanup
│   ├── uploads/               # User-isolated non-public evidence store (gitignored)
│   ├── reports/               # Generated forensic PDF dossiers (gitignored)
│   └── requirements.txt
└── models/                    # Hugging Face weight cache (gitignored)
```

---

## Integrated Pretrained AI Models & Documented Limitations

VerifyX integrates publicly available pretrained models and deterministic forensic tooling without fabricating predictions or conflating AI signals with cryptographic proof:

| Modality | Pretrained Model / Tool | Architecture & Task | Known Limitations |
|---|---|---|---|
| **Image (AI-Generated)** | `buildborderless/CommunityForensics-DeepfakeDet-ViT` (MIT) + `Smogy/SMOGY-Ai-images-detector` (CC-BY-NC-4.0) | Dual ViT-Small (`384x384`) + Swin-Base (`224x224`) ensemble with aspect-preserving square tiling and calibrated `INCONCLUSIVE` guard | Returns `INCONCLUSIVE` when inputs are heavily downscaled (`<360px` short edge), JPEG-degraded, or when models strongly disagree rather than claiming authentic. |
| **Image & Video Faces** | `Fealtyy/deepfake-detector-efficientnet-b4` (MIT) + OpenCV ResNet-10 SSD | EfficientNet-B4 CNN classifying cropped faces (`real` vs `fake`), trained on FaceForensics++, StyleGAN2, and 140k faces | Frame-by-frame analysis (no temporal lip/blink modeling); lower accuracy on extreme poses, heavy compression, or diffusion face-swaps. |
| **Video Timeline** | OpenCV (`cv2.VideoCapture`) + FFmpeg fallback + ViT/Face CNN | Uniformly samples representative frames across duration and generates interactive timestamp timeline | **Sampling Limitation:** Manipulation occurring exclusively between sampled timestamps may not be detected. |
| **Audio Synthetic Speech** | `MelodyMachine/Deepfake-audio-detection-V2` (Apache-2.0) + Librosa | `Wav2Vec2ForSequenceClassification` (`16 kHz` sliding windows) + acoustic spectral telemetry | Trained on specific spoofing corpora; background noise, non-English accents, and low-bitrate compression affect scores. |
| **Document Verification** | PyMuPDF (`fitz`) + Tesseract OCR 5.5 + PyHanko PKCS#7 + `c2pa-python` | PDF metadata/structure audit, native vs OCR text similarity, cryptographic signature & C2PA manifest verification | OCR and metadata cannot independently prove authenticity; unsigned PDFs are not automatically fraudulent. |

---

## Authenticity Assessment Engine

VerifyX evaluates **AI/manipulation signals** separately from **cryptographic integrity & provenance**:
- **VERIFIED**: Supported by trusted SHA-256 reference hash match, verified C2PA credentials, or intact PDF PKCS#7 ByteRange signature with no credible tampering indicators.
- **SUSPICIOUS**: One or more credible AI manipulation flags, metadata generative software markers, hash mismatches, or broken digital signature coverages detected.
- **UNABLE TO VERIFY**: Insufficient provenance evidence to establish authenticity (e.g., clean media without trusted reference hash, C2PA manifest, or signature). Missing signatures do **not** mean a file is fake.

---

## Running Locally

### 1. Backend (FastAPI + AI Models)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
API docs: `http://127.0.0.1:8000/docs` • Health check: `http://127.0.0.1:8000/api/health`

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm run dev
```
Web application: `http://127.0.0.1:5173`

---

## Security & Legal Disclaimer
- Passwords hashed with **bcrypt**; API routes protected by signed **HS256 JWT** tokens.
- Uploads enforce extension checks, magic-byte MIME inspection (`filetype`), 50 MB size ceiling, sanitized display names, isolated non-public storage, and zero execution.
- Automated AI assessments and forensic heuristics are **supporting investigative indicators** and do not constitute definitive proof for legal proceedings.
