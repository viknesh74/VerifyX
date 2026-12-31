"""Central forensic orchestration service routing validated evidence through detectors and assessment."""

from __future__ import annotations

import time
import uuid
from datetime import datetime, timezone
from typing import Any

from app.detectors.audio_detector import analyze_audio
from app.detectors.document_verifier import verify_document
from app.detectors.image_detector import analyze_image
from app.detectors.video_detector import analyze_video
from app.models.database import insert_analysis, now_iso, update_analysis_report_path
from app.services.assessment_engine import compute_authenticity_assessment
from app.services.integrity_service import run_integrity_checks
from app.services.metadata_service import (
    extract_audio_metadata,
    extract_document_metadata,
    extract_image_metadata,
    extract_video_metadata,
)
from app.services.report_service import generate_forensic_pdf_report
from app.utils.file_security import ValidatedUpload


def _new_analysis_id() -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    suffix = uuid.uuid4().hex[:6].upper()
    return f"VX-{stamp}-{suffix}"


def execute_forensic_pipeline(
    *,
    validated: ValidatedUpload,
    media_type: str,
    user: dict[str, Any],
    reference_sha256: str | None = None,
) -> dict[str, Any]:
    """Run metadata, integrity, AI detection, authenticity assessment, DB persistence, and PDF export."""
    started = time.perf_counter()
    file_path = validated.stored_path

    # 1. Cryptographic Integrity & Provenance
    integrity = run_integrity_checks(
        file_path=file_path,
        mime_type=validated.mime_type,
        reference_sha256=reference_sha256,
    )

    # 2. Modality Metadata + Specialized Detection Engine
    if media_type == "image":
        metadata = extract_image_metadata(file_path)
        ai_result = analyze_image(file_path)
    elif media_type == "video":
        metadata = extract_video_metadata(file_path)
        ai_result = analyze_video(file_path, metadata)
    elif media_type == "audio":
        metadata = extract_audio_metadata(file_path)
        ai_result = analyze_audio(file_path, metadata)
    elif media_type == "document":
        metadata = extract_document_metadata(file_path)
        ai_result = verify_document(file_path, metadata)
    else:
        raise ValueError(f"Unsupported media type: {media_type}")

    # 3. Explainable Authenticity Assessment
    assessment = compute_authenticity_assessment(
        media_type=media_type,
        integrity=integrity,
        metadata=metadata,
        ai_result=ai_result,
        extra_indicators=ai_result["indicators"],
    )

    elapsed_ms = int((time.perf_counter() - started) * 1000)
    analysis_id = _new_analysis_id()
    created_at = now_iso()

    record: dict[str, Any] = {
        "id": analysis_id,
        "user_id": user["id"],
        "file_name": validated.display_name,
        "stored_path": str(file_path),
        "media_type": media_type,
        "mime_type": validated.mime_type,
        "file_extension": validated.extension,
        "file_size_bytes": validated.size_bytes,
        "sha256_hash": integrity["sha256_hash"],
        "reference_sha256": integrity["reference_sha256"],
        "hash_match_status": integrity["hash_match_status"],
        "final_status": assessment["final_status"],
        "status_reason": assessment["status_reason"],
        "ai_model_used": ai_result["model_used"],
        "model_prediction": ai_result["prediction"],
        "confidence_score": ai_result.get("confidence_score"),
        "inference_mode": ai_result["inference_mode"],
        "metadata": metadata,
        "credentials": {
            "c2pa": integrity["c2pa"],
            "pdf_signature": integrity["pdf_signature"],
        },
        "indicators": [ind.model_dump() for ind in assessment["indicators"]],
        "details": ai_result["details"],
        "technical_explanation": assessment["technical_explanation"],
        "limitations": ai_result["limitations"],
        "report_path": None,
        "processing_time_ms": elapsed_ms,
        "is_sample_demo": False,
        "created_at": created_at,
    }

    insert_analysis(record)

    # Pre-generate PDF dossier
    try:
        pdf_path = generate_forensic_pdf_report(record, user)
        record["report_path"] = str(pdf_path)
        update_analysis_report_path(analysis_id, user["id"], str(pdf_path))
    except Exception:
        pass

    return record
