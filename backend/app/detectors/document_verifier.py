"""Document authenticity verifier combining PyMuPDF parsing, Tesseract OCR, and image forensics."""

from __future__ import annotations

import difflib
import logging
import os
from pathlib import Path
from typing import Any

import pymupdf as fitz
import pytesseract
from PIL import Image

from app.config import resolve_tesseract_cmd
from app.detectors.image_detector import analyze_image
from app.schemas.analysis import IndicatorItem

logger = logging.getLogger("verifyx.document")

DOCUMENT_LIMITATIONS = [
    "OCR text extraction and PDF metadata tags cannot independently verify whether a document was issued by a legitimate authority.",
    "A PDF without an embedded digital signature is NOT automatically forged; many genuine documents are distributed unsigned.",
    "Text-layer vs OCR similarity can flag hidden overlays or visual edits, but layout formatting or complex fonts can also lower string similarity.",
]


def _configure_tesseract() -> tuple[bool, str | None]:
    cmd = resolve_tesseract_cmd()
    if not cmd:
        return False, None
    cmd_path = Path(cmd)
    bin_dir = str(cmd_path.parent)
    if bin_dir not in os.environ.get("PATH", ""):
        os.environ["PATH"] = bin_dir + os.pathsep + os.environ.get("PATH", "")
    pytesseract.pytesseract.tesseract_cmd = str(cmd_path)
    tessdata_dir = cmd_path.parent.parent / "share" / "tessdata"
    if tessdata_dir.is_dir():
        os.environ["TESSDATA_PREFIX"] = str(tessdata_dir)
    return True, str(cmd_path)


def _run_tesseract_ocr(pil_img: Image.Image) -> tuple[str, str | None]:
    available, cmd = _configure_tesseract()
    if not available:
        return "", None
    try:
        text = pytesseract.image_to_string(pil_img, lang="eng")
        return text.strip(), f"Tesseract OCR ({Path(cmd).name})"
    except Exception as exc:
        logger.warning("Tesseract OCR invocation warning: %s", exc)
        return "", f"Tesseract error: {str(exc)[:100]}"


def verify_document(file_path: Path, doc_meta: dict[str, Any]) -> dict[str, Any]:
    """Verify PDF or image-scanned document using structural inspection, Tesseract OCR, and visual checks."""
    ext = file_path.suffix.lower()
    indicators: list[IndicatorItem] = []

    if ext in {".jpg", ".jpeg", ".png"}:
        # Photographed / scanned document image: run Tesseract OCR + Image forensic model
        with Image.open(file_path) as img:
            pil_rgb = img.convert("RGB")
        ocr_text, ocr_engine = _run_tesseract_ocr(pil_rgb)
        img_res = analyze_image(file_path)
        indicators.extend(img_res["indicators"])

        if ocr_text:
            indicators.append(
                IndicatorItem(
                    code="OCR_EXTRACTED",
                    category="structure",
                    severity="info",
                    title="Tesseract OCR Text Extracted from Document Image",
                    detail=f"Extracted {len(ocr_text)} characters via {ocr_engine}.",
                )
            )

        return {
            "inference_mode": img_res["inference_mode"],
            "model_used": f"{img_res['model_used']} + {ocr_engine or 'OCR unavailable'}",
            "prediction": img_res["prediction"],
            "confidence_score": img_res["confidence_score"],
            "is_suspicious_ai": img_res["is_suspicious_ai"],
            "indicators": indicators,
            "details": {
                **img_res["details"],
                "document_mode": "image_scan",
                "ocr_engine": ocr_engine or "Unavailable",
                "native_text_excerpt": "",
                "ocr_text_excerpt": ocr_text[:2000],
                "text_ocr_similarity": None,
            },
            "limitations": DOCUMENT_LIMITATIONS + img_res["limitations"],
        }

    # Native / Hybrid PDF Document Analysis
    native_chunks: list[str] = []
    ocr_chunks: list[str] = []
    ocr_engine_used: str | None = None
    embedded_image_count = 0
    hidden_text_detected = False

    try:
        with fitz.open(str(file_path)) as doc:
            pages_to_scan = min(doc.page_count, 8)
            for idx in range(pages_to_scan):
                page = doc.load_page(idx)
                native_chunks.append(page.get_text("text").strip())
                embedded_image_count += len(page.get_images(full=False))
                # Detect invisible / white-on-white or microscopic text overlays
                try:
                    tdict = page.get_text("dict")
                    for block in tdict.get("blocks", []):
                        for line in block.get("lines", []):
                            for span in line.get("spans", []):
                                text_val = (span.get("text") or "").strip()
                                if text_val and float(span.get("size", 10.0)) < 1.5:
                                    hidden_text_detected = True
                except Exception:
                    pass
                pix = page.get_pixmap(dpi=180, alpha=False)
                pil_page = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                page_ocr, engine_name = _run_tesseract_ocr(pil_page)
                if engine_name and ocr_engine_used is None:
                    ocr_engine_used = engine_name
                if page_ocr:
                    ocr_chunks.append(page_ocr)
    except Exception as exc:
        indicators.append(
            IndicatorItem(
                code="PDF_PARSE_ERROR",
                category="structure",
                severity="high",
                title="Malformed or Unreadable PDF Structure",
                detail=f"PyMuPDF failed to parse document cleanly: {exc}",
            )
        )

    if hidden_text_detected:
        indicators.append(
            IndicatorItem(
                code="PDF_MICROSCOPIC_TEXT",
                category="manipulation",
                severity="medium",
                title="Microscopic / Hidden Text Overlay Detected",
                detail="Document contains text spans smaller than 1.5pt, a technique sometimes used to mask or spoof searchable text layers.",
            )
        )

    native_text = "\n".join(c for c in native_chunks if c).strip()
    ocr_text = "\n".join(c for c in ocr_chunks if c).strip()

    similarity: float | None = None
    if native_text and ocr_text:
        norm_native = " ".join(native_text.lower().split())[:4000]
        norm_ocr = " ".join(ocr_text.lower().split())[:4000]
        similarity = round(difflib.SequenceMatcher(None, norm_native, norm_ocr).ratio(), 4)
        if similarity < 0.45 and len(norm_native) > 40 and len(norm_ocr) > 40:
            indicators.append(
                IndicatorItem(
                    code="PDF_TEXT_OCR_MISMATCH",
                    category="manipulation",
                    severity="medium",
                    title="Significant Native Text vs OCR Content Mismatch",
                    detail=(
                        f"Embedded PDF text stream and rendered OCR text match at only {similarity * 100:.1f}%, "
                        "which can indicate hidden overlaid text or rasterized edits."
                    ),
                )
            )
        else:
            indicators.append(
                IndicatorItem(
                    code="PDF_TEXT_OCR_CONSISTENT",
                    category="structure",
                    severity="info",
                    title="Embedded Text Layer Consistent with Visual OCR",
                    detail=f"Native PDF text and Tesseract OCR align at {similarity * 100:.1f}% similarity.",
                )
            )

    if doc_meta.get("has_javascript"):
        indicators.append(
            IndicatorItem(
                code="PDF_ACTIVE_JAVASCRIPT",
                category="structure",
                severity="medium",
                title="Embedded JavaScript Actions Detected in PDF",
                detail="Document contains /JS or /JavaScript dictionary objects; inspect before trusting.",
            )
        )

    rev_count = int(doc_meta.get("revision_eof_count") or 0)
    if rev_count > 2 and not doc_meta.get("has_signature_fields"):
        indicators.append(
            IndicatorItem(
                code="PDF_MULTIPLE_REVISIONS",
                category="structure",
                severity="low",
                title="Multiple Incremental PDF Revisions Detected",
                detail=f"Detected {rev_count} %%EOF markers indicating post-creation incremental saves.",
            )
        )

    # Check metadata timestamp inconsistency (ModDate earlier than CreationDate)
    created_raw = str(doc_meta.get("creation_date") or doc_meta.get("created") or "").strip()
    mod_raw = str(doc_meta.get("mod_date") or doc_meta.get("modified") or "").strip()
    if created_raw and mod_raw and len(created_raw) >= 10 and len(mod_raw) >= 10:
        if mod_raw[:16] < created_raw[:16]:
            indicators.append(
                IndicatorItem(
                    code="PDF_DATE_ANOMALY",
                    category="metadata",
                    severity="low",
                    title="Metadata Timestamp Inconsistency",
                    detail=f"Modification timestamp ({mod_raw[:16]}) precedes creation timestamp ({created_raw[:16]}).",
                )
            )

    has_structural_warning = any(i.severity in {"high", "medium"} for i in indicators)
    return {
        "inference_mode": "deterministic_forensics",
        "model_used": f"PyMuPDF + {ocr_engine_used or 'Tesseract OCR'} + PyHanko PKCS#7",
        "prediction": (
            "Document Structural Inconsistencies Flagged"
            if has_structural_warning
            else "No Structural Tampering Indicators Flagged"
        ),
        "confidence_score": None,
        "is_suspicious_ai": has_structural_warning,
        "indicators": indicators,
        "details": {
            "document_mode": "pdf",
            "ocr_engine": ocr_engine_used or "Unavailable",
            "native_text_length": len(native_text),
            "ocr_text_length": len(ocr_text),
            "native_text_excerpt": native_text[:2000],
            "ocr_text_excerpt": ocr_text[:2000],
            "text_ocr_similarity": similarity,
            "revision_eof_count": rev_count,
            "embedded_image_count": embedded_image_count,
            "hidden_text_detected": hidden_text_detected,
        },
        "limitations": DOCUMENT_LIMITATIONS,
    }
