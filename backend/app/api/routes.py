"""FastAPI REST endpoints for VerifyX forensic workflows, history, reports, and auth."""

from __future__ import annotations

import hashlib
import json
import logging
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, JSONResponse

from app.config import APP_NAME, resolve_tesseract_cmd
from app.detectors.model_registry import registry
from app.models.database import (
    delete_analysis_by_id,
    get_analysis_by_id,
    get_dashboard_statistics,
    list_analyses,
    list_audit_logs,
    log_audit_event,
    now_iso,
    update_analysis_report_path,
)
from app.schemas.analysis import (
    AnalysisHistoryResponse,
    AnalysisPublicRecord,
    DashboardStatisticsResponse,
    HealthResponse,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from app.services.analysis_engine import execute_forensic_pipeline
from app.services.auth_service import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    authenticate_user,
    create_access_token,
    get_current_user,
    register_new_user,
)
from app.services.report_service import generate_forensic_pdf_report
from app.utils.file_security import cleanup_file, validate_and_store_upload

router = APIRouter(prefix="/api")
logger = logging.getLogger("verifyx.api")


def _to_public_record(record: dict[str, Any]) -> AnalysisPublicRecord:
    """Strip internal filesystem paths before returning an analysis record to the frontend."""
    clean = {k: v for k, v in record.items() if k not in {"stored_path", "report_path", "user_id"}}
    return AnalysisPublicRecord(**clean)


# -------------------- HEALTH & SYSTEM DIAGNOSTICS --------------------


@router.get("/health", response_model=HealthResponse, tags=["System"])
def health_check() -> HealthResponse:
    import c2pa
    import imageio_ffmpeg

    tesseract_cmd = resolve_tesseract_cmd()
    return HealthResponse(
        status="ok",
        app_name=APP_NAME,
        version="1.0.0",
        models=registry.status_summary(),
        tools={
            "tesseract_ocr": "available" if tesseract_cmd else "missing",
            "ffmpeg": "available" if imageio_ffmpeg.get_ffmpeg_exe() else "missing",
            "c2pa_sdk": getattr(c2pa, "__version__", None) or c2pa.version(),
            "pdf_signature_validator": "pyhanko",
        },
    )


# -------------------- AUTHENTICATION --------------------


@router.post("/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED, tags=["Auth"])
def register(req: RegisterRequest) -> TokenResponse:
    user = register_new_user(req)
    token = create_access_token(user)
    return TokenResponse(
        access_token=token,
        expires_in_minutes=ACCESS_TOKEN_EXPIRE_MINUTES,
        user=UserResponse(**user),
    )


@router.post("/auth/login", response_model=TokenResponse, tags=["Auth"])
def login(req: LoginRequest) -> TokenResponse:
    user = authenticate_user(req)
    token = create_access_token(user)
    return TokenResponse(
        access_token=token,
        expires_in_minutes=ACCESS_TOKEN_EXPIRE_MINUTES,
        user=UserResponse(**user),
    )


@router.post("/auth/logout", tags=["Auth"])
def logout(_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, str]:
    return {"status": "logged_out"}


@router.get("/auth/me", response_model=UserResponse, tags=["Auth"])
def me(user: dict[str, Any] = Depends(get_current_user)) -> UserResponse:
    return UserResponse(**user)


# -------------------- MODALITY ANALYSIS ENDPOINTS --------------------


@router.post("/analyze/image", response_model=AnalysisPublicRecord, tags=["Analysis"])
async def analyze_image_endpoint(
    file: UploadFile = File(...),
    reference_sha256: str | None = Form(default=None),
    user: dict[str, Any] = Depends(get_current_user),
) -> AnalysisPublicRecord:
    validated = await validate_and_store_upload(
        file, expected_category="image", user_id=user["id"]
    )
    try:
        record = await run_in_threadpool(
            execute_forensic_pipeline,
            validated=validated,
            media_type="image",
            user=user,
            reference_sha256=reference_sha256,
        )
        return _to_public_record(record)
    except HTTPException:
        cleanup_file(validated.stored_path)
        raise
    except Exception as exc:
        cleanup_file(validated.stored_path)
        logger.exception("Image analysis failed unexpectedly for file=%s", validated.display_name)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Image analysis engine error: {exc}",
        ) from exc


@router.post("/analyze/video", response_model=AnalysisPublicRecord, tags=["Analysis"])
async def analyze_video_endpoint(
    file: UploadFile = File(...),
    reference_sha256: str | None = Form(default=None),
    user: dict[str, Any] = Depends(get_current_user),
) -> AnalysisPublicRecord:
    validated = await validate_and_store_upload(
        file, expected_category="video", user_id=user["id"]
    )
    try:
        record = await run_in_threadpool(
            execute_forensic_pipeline,
            validated=validated,
            media_type="video",
            user=user,
            reference_sha256=reference_sha256,
        )
        return _to_public_record(record)
    except HTTPException:
        cleanup_file(validated.stored_path)
        raise
    except Exception as exc:
        cleanup_file(validated.stored_path)
        logger.exception("Video analysis failed unexpectedly for file=%s", validated.display_name)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Video analysis engine error: {exc}",
        ) from exc


@router.post("/analyze/audio", response_model=AnalysisPublicRecord, tags=["Analysis"])
async def analyze_audio_endpoint(
    file: UploadFile = File(...),
    reference_sha256: str | None = Form(default=None),
    user: dict[str, Any] = Depends(get_current_user),
) -> AnalysisPublicRecord:
    validated = await validate_and_store_upload(
        file, expected_category="audio", user_id=user["id"]
    )
    try:
        record = await run_in_threadpool(
            execute_forensic_pipeline,
            validated=validated,
            media_type="audio",
            user=user,
            reference_sha256=reference_sha256,
        )
        return _to_public_record(record)
    except HTTPException:
        cleanup_file(validated.stored_path)
        raise
    except Exception as exc:
        cleanup_file(validated.stored_path)
        logger.exception("Audio analysis failed unexpectedly for file=%s", validated.display_name)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Audio analysis engine error: {exc}",
        ) from exc


@router.post("/verify/document", response_model=AnalysisPublicRecord, tags=["Analysis"])
async def verify_document_endpoint(
    file: UploadFile = File(...),
    reference_sha256: str | None = Form(default=None),
    user: dict[str, Any] = Depends(get_current_user),
) -> AnalysisPublicRecord:
    validated = await validate_and_store_upload(
        file, expected_category="document", user_id=user["id"]
    )
    try:
        record = await run_in_threadpool(
            execute_forensic_pipeline,
            validated=validated,
            media_type="document",
            user=user,
            reference_sha256=reference_sha256,
        )
        return _to_public_record(record)
    except HTTPException:
        cleanup_file(validated.stored_path)
        raise
    except Exception as exc:
        cleanup_file(validated.stored_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Document verification engine error: {exc}",
        ) from exc


# -------------------- HISTORY, REPORTS & DASHBOARD --------------------


@router.get("/dashboard/statistics", response_model=DashboardStatisticsResponse, tags=["Dashboard"])
def dashboard_statistics(user: dict[str, Any] = Depends(get_current_user)) -> DashboardStatisticsResponse:
    stats = get_dashboard_statistics(user["id"])
    return DashboardStatisticsResponse(**stats)


@router.get("/analysis/history", response_model=AnalysisHistoryResponse, tags=["History"])
def analysis_history(
    search: str | None = Query(default=None),
    media_type: str | None = Query(default=None),
    final_status: str | None = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_order: str = Query(default="desc"),
    user: dict[str, Any] = Depends(get_current_user),
) -> AnalysisHistoryResponse:
    rows = list_analyses(
        user_id=user["id"],
        search=search,
        media_type=media_type,
        final_status=final_status,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return AnalysisHistoryResponse(
        total=len(rows),
        items=[_to_public_record(r) for r in rows],
    )


@router.get("/analysis/{analysis_id}", response_model=AnalysisPublicRecord, tags=["History"])
def get_analysis(
    analysis_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> AnalysisPublicRecord:
    record = get_analysis_by_id(analysis_id, user["id"])
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis record '{analysis_id}' not found.",
        )
    return _to_public_record(record)


@router.get("/report/{analysis_id}", tags=["Reports"])
def get_report(
    analysis_id: str,
    format: str = Query(default="json"),
    user: dict[str, Any] = Depends(get_current_user),
):
    record = get_analysis_by_id(analysis_id, user["id"])
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Report '{analysis_id}' not found.",
        )

    if format.lower() == "pdf":
        report_path_str = record.get("report_path")
        report_path = Path(report_path_str) if report_path_str else None
        if not report_path or not report_path.is_file():
            report_path = generate_forensic_pdf_report(record, user)
            update_analysis_report_path(analysis_id, user["id"], str(report_path))
        log_audit_event(
            user_id=user["id"],
            action="REPORT_EXPORTED_PDF",
            target_id=analysis_id,
            summary=f"Exported official PDF dossier for '{record['file_name']}'",
        )
        return FileResponse(
            path=str(report_path),
            media_type="application/pdf",
            filename=f"VerifyX_Report_{analysis_id}.pdf",
        )

    if format.lower() == "bundle":
        public_payload = _to_public_record(record).model_dump()
        canonical = json.dumps(public_payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
        bundle_sha256 = hashlib.sha256(canonical).hexdigest()
        log_audit_event(
            user_id=user["id"],
            action="EVIDENCE_BUNDLE_EXPORTED",
            target_id=analysis_id,
            summary=f"Exported signed JSON evidence bundle for '{record['file_name']}'",
        )
        return JSONResponse(
            content={
                "schema_version": "1.0",
                "authority": "Government of Dubai — VerifyX Digital Forensics",
                "exported_at": now_iso(),
                "exported_by": user.get("username"),
                "bundle_sha256": bundle_sha256,
                "record": public_payload,
            },
            headers={
                "Content-Disposition": f'attachment; filename="VerifyX_Bundle_{analysis_id}.json"'
            },
        )

    return _to_public_record(record)


@router.get("/audit-logs", tags=["Audit"])
def get_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    items = list_audit_logs(user["id"], limit=limit)
    return {"total": len(items), "items": items}


@router.delete("/analysis/{analysis_id}", tags=["History"])
def delete_analysis(
    analysis_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    deleted = delete_analysis_by_id(analysis_id, user["id"])
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis record '{analysis_id}' not found.",
        )
    cleanup_file(deleted.get("stored_path"))
    cleanup_file(deleted.get("report_path"))
    log_audit_event(
        user_id=user["id"],
        action="EVIDENCE_DELETED",
        target_id=analysis_id,
        summary=f"Permanently deleted evidence record '{deleted.get('file_name', analysis_id)}'",
    )
    return {"deleted": True, "id": analysis_id}
