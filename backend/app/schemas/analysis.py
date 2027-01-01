"""Pydantic v2 request and response schemas."""

from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field, field_validator


FinalStatus = Literal["VERIFIED", "SUSPICIOUS", "UNABLE TO VERIFY"]
MediaType = Literal["image", "video", "audio", "document"]


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=40, pattern=r"^[a-zA-Z0-9_.-]+$")
    email: str = Field(..., min_length=5, max_length=120)
    full_name: str = Field(..., min_length=2, max_length=80)
    organization: str = Field(default="Digital Forensics Division", max_length=100)
    role: str = Field(default="Forensic Investigator", max_length=60)
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Invalid email address format")
        return v.strip().lower()


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    full_name: str
    organization: str
    role: str
    created_at: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserResponse


class IndicatorItem(BaseModel):
    code: str
    category: Literal["ai_detection", "manipulation", "metadata", "provenance", "integrity", "structure"]
    severity: Literal["info", "low", "medium", "high"]
    title: str
    detail: str


class AnalysisPublicRecord(BaseModel):
    id: str
    file_name: str
    media_type: MediaType
    mime_type: str
    file_extension: str
    file_size_bytes: int
    sha256_hash: str
    reference_sha256: str | None = None
    hash_match_status: str
    final_status: FinalStatus
    status_reason: str
    ai_model_used: str
    model_prediction: str
    confidence_score: float | None = None
    inference_mode: str
    metadata: dict[str, Any]
    credentials: dict[str, Any]
    indicators: list[IndicatorItem]
    details: dict[str, Any]
    technical_explanation: str
    limitations: list[str]
    processing_time_ms: int
    is_sample_demo: bool = False
    created_at: str


class AnalysisSummaryItem(BaseModel):
    id: str
    file_name: str
    media_type: MediaType
    final_status: FinalStatus
    detection_status: str | None = None
    ai_model_used: str
    model_prediction: str
    confidence_score: float | None = None
    inference_mode: str
    is_sample_demo: bool = False
    created_at: str


class AnalysisHistoryResponse(BaseModel):
    total: int
    items: list[AnalysisPublicRecord]


class DashboardStatisticsResponse(BaseModel):
    total_analyzed: int
    verified_count: int
    suspicious_count: int
    unable_to_verify_count: int
    contains_demo_samples: bool
    media_distribution: list[dict[str, Any]]
    status_distribution: list[dict[str, Any]]
    timeline: list[dict[str, Any]]
    recent_analyses: list[AnalysisSummaryItem]


class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    models: dict[str, Any]
    tools: dict[str, Any]
