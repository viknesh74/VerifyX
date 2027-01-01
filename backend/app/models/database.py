"""SQLite persistence layer for users and forensic analysis records."""

from __future__ import annotations

import json
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Iterator

from app.config import DB_PATH

_DB_LOCK = threading.Lock()


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    """Yield a configured SQLite connection with WAL mode and Row factory."""
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False, timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create schema tables and indexes if they do not exist."""
    with _DB_LOCK, get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                full_name TEXT NOT NULL,
                organization TEXT NOT NULL DEFAULT 'Digital Forensics Unit',
                role TEXT NOT NULL DEFAULT 'Forensic Investigator',
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS analyses (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                file_name TEXT NOT NULL,
                stored_path TEXT NOT NULL,
                media_type TEXT NOT NULL,
                mime_type TEXT NOT NULL,
                file_extension TEXT NOT NULL,
                file_size_bytes INTEGER NOT NULL,
                sha256_hash TEXT NOT NULL,
                reference_sha256 TEXT,
                hash_match_status TEXT NOT NULL DEFAULT 'no_reference',
                final_status TEXT NOT NULL,
                status_reason TEXT NOT NULL,
                ai_model_used TEXT NOT NULL,
                model_prediction TEXT NOT NULL,
                confidence_score REAL,
                inference_mode TEXT NOT NULL,
                metadata_json TEXT NOT NULL,
                credentials_json TEXT NOT NULL,
                indicators_json TEXT NOT NULL,
                details_json TEXT NOT NULL,
                technical_explanation TEXT NOT NULL,
                limitations_json TEXT NOT NULL,
                report_path TEXT,
                processing_time_ms INTEGER NOT NULL DEFAULT 0,
                is_sample_demo INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_analyses_user_created
                ON analyses (user_id, created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_analyses_status
                ON analyses (user_id, final_status);
            CREATE INDEX IF NOT EXISTS idx_analyses_media
                ON analyses (user_id, media_type);

            CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                action TEXT NOT NULL,
                target_id TEXT,
                summary TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_audit_logs_user_created
                ON audit_logs (user_id, created_at DESC);
            """
        )


def now_iso() -> str:
    """Return current UTC timestamp in ISO-8601 format."""
    return datetime.now(timezone.utc).isoformat()


def create_user(
    *,
    user_id: str,
    username: str,
    email: str,
    full_name: str,
    organization: str,
    role: str,
    password_hash: str,
) -> dict[str, Any]:
    created_at = now_iso()
    with _DB_LOCK, get_connection() as conn:
        conn.execute(
            """
            INSERT INTO users (id, username, email, full_name, organization, role, password_hash, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, username.lower(), email.lower(), full_name, organization, role, password_hash, created_at),
        )
    return {
        "id": user_id,
        "username": username.lower(),
        "email": email.lower(),
        "full_name": full_name,
        "organization": organization,
        "role": role,
        "created_at": created_at,
    }


def get_user_by_identifier(identifier: str) -> dict[str, Any] | None:
    norm = identifier.strip().lower()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1",
            (norm, norm),
        ).fetchone()
    return dict(row) if row else None


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, username, email, full_name, organization, role, created_at FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
    return dict(row) if row else None


def insert_analysis(record: dict[str, Any]) -> None:
    with _DB_LOCK, get_connection() as conn:
        conn.execute(
            """
            INSERT INTO analyses (
                id, user_id, file_name, stored_path, media_type, mime_type, file_extension,
                file_size_bytes, sha256_hash, reference_sha256, hash_match_status,
                final_status, status_reason, ai_model_used, model_prediction, confidence_score,
                inference_mode, metadata_json, credentials_json, indicators_json, details_json,
                technical_explanation, limitations_json, report_path, processing_time_ms,
                is_sample_demo, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                record["id"],
                record["user_id"],
                record["file_name"],
                record["stored_path"],
                record["media_type"],
                record["mime_type"],
                record["file_extension"],
                record["file_size_bytes"],
                record["sha256_hash"],
                record.get("reference_sha256"),
                record.get("hash_match_status", "no_reference"),
                record["final_status"],
                record["status_reason"],
                record["ai_model_used"],
                record["model_prediction"],
                record.get("confidence_score"),
                record["inference_mode"],
                json.dumps(record["metadata"], ensure_ascii=False),
                json.dumps(record["credentials"], ensure_ascii=False),
                json.dumps(record["indicators"], ensure_ascii=False),
                json.dumps(record["details"], ensure_ascii=False),
                record["technical_explanation"],
                json.dumps(record["limitations"], ensure_ascii=False),
                record.get("report_path"),
                record.get("processing_time_ms", 0),
                1 if record.get("is_sample_demo") else 0,
                record["created_at"],
            ),
        )


def _deserialize_row(row: sqlite3.Row) -> dict[str, Any]:
    raw = dict(row)
    return {
        "id": raw["id"],
        "user_id": raw["user_id"],
        "file_name": raw["file_name"],
        "stored_path": raw["stored_path"],
        "media_type": raw["media_type"],
        "mime_type": raw["mime_type"],
        "file_extension": raw["file_extension"],
        "file_size_bytes": raw["file_size_bytes"],
        "sha256_hash": raw["sha256_hash"],
        "reference_sha256": raw["reference_sha256"],
        "hash_match_status": raw["hash_match_status"],
        "final_status": raw["final_status"],
        "status_reason": raw["status_reason"],
        "ai_model_used": raw["ai_model_used"],
        "model_prediction": raw["model_prediction"],
        "confidence_score": raw["confidence_score"],
        "inference_mode": raw["inference_mode"],
        "metadata": json.loads(raw["metadata_json"]),
        "credentials": json.loads(raw["credentials_json"]),
        "indicators": json.loads(raw["indicators_json"]),
        "details": json.loads(raw["details_json"]),
        "technical_explanation": raw["technical_explanation"],
        "limitations": json.loads(raw["limitations_json"]),
        "report_path": raw["report_path"],
        "processing_time_ms": raw["processing_time_ms"],
        "is_sample_demo": bool(raw["is_sample_demo"]),
        "created_at": raw["created_at"],
    }


def list_analyses(
    *,
    user_id: str,
    search: str | None = None,
    media_type: str | None = None,
    final_status: str | None = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
) -> list[dict[str, Any]]:
    clauses = ["user_id = ?"]
    params: list[Any] = [user_id]

    if search:
        clauses.append("(LOWER(file_name) LIKE ? OR LOWER(id) LIKE ? OR LOWER(sha256_hash) LIKE ?)")
        pattern = f"%{search.strip().lower()}%"
        params.extend([pattern, pattern, pattern])

    if media_type and media_type != "all":
        clauses.append("media_type = ?")
        params.append(media_type)

    if final_status and final_status != "all":
        clauses.append("final_status = ?")
        params.append(final_status)

    allowed_sort = {
        "created_at": "created_at",
        "file_name": "file_name",
        "final_status": "final_status",
        "media_type": "media_type",
        "confidence_score": "COALESCE(confidence_score, -1)",
    }
    order_col = allowed_sort.get(sort_by, "created_at")
    order_dir = "ASC" if sort_order.lower() == "asc" else "DESC"

    sql = f"SELECT * FROM analyses WHERE {' AND '.join(clauses)} ORDER BY {order_col} {order_dir}"
    with get_connection() as conn:
        rows = conn.execute(sql, params).fetchall()
    return [_deserialize_row(r) for r in rows]


def get_analysis_by_id(analysis_id: str, user_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM analyses WHERE id = ? AND user_id = ?",
            (analysis_id, user_id),
        ).fetchone()
    return _deserialize_row(row) if row else None


def update_analysis_report_path(analysis_id: str, user_id: str, report_path: str) -> None:
    with _DB_LOCK, get_connection() as conn:
        conn.execute(
            "UPDATE analyses SET report_path = ? WHERE id = ? AND user_id = ?",
            (report_path, analysis_id, user_id),
        )


def delete_analysis_by_id(analysis_id: str, user_id: str) -> dict[str, Any] | None:
    existing = get_analysis_by_id(analysis_id, user_id)
    if not existing:
        return None
    with _DB_LOCK, get_connection() as conn:
        conn.execute(
            "DELETE FROM analyses WHERE id = ? AND user_id = ?",
            (analysis_id, user_id),
        )
    return existing


def get_dashboard_statistics(user_id: str) -> dict[str, Any]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM analyses WHERE user_id = ? ORDER BY created_at DESC",
            (user_id,),
        ).fetchall()

    items = [_deserialize_row(r) for r in rows]
    total = len(items)
    verified = sum(1 for i in items if i["final_status"] == "VERIFIED")
    suspicious = sum(1 for i in items if i["final_status"] == "SUSPICIOUS")
    unable = sum(1 for i in items if i["final_status"] == "UNABLE TO VERIFY")

    media_counts = {"image": 0, "video": 0, "audio": 0, "document": 0}
    for item in items:
        mt = item["media_type"]
        if mt in media_counts:
            media_counts[mt] += 1

    timeline_map: dict[str, dict[str, Any]] = {}
    for item in reversed(items):
        day = item["created_at"][:10]
        if day not in timeline_map:
            timeline_map[day] = {
                "date": day,
                "verified": 0,
                "suspicious": 0,
                "unable_to_verify": 0,
                "total": 0,
            }
        bucket = timeline_map[day]
        bucket["total"] += 1
        if item["final_status"] == "VERIFIED":
            bucket["verified"] += 1
        elif item["final_status"] == "SUSPICIOUS":
            bucket["suspicious"] += 1
        else:
            bucket["unable_to_verify"] += 1

    return {
        "total_analyzed": total,
        "verified_count": verified,
        "suspicious_count": suspicious,
        "unable_to_verify_count": unable,
        "contains_demo_samples": any(i["is_sample_demo"] for i in items),
        "media_distribution": [
            {"category": "Image", "key": "image", "count": media_counts["image"]},
            {"category": "Video", "key": "video", "count": media_counts["video"]},
            {"category": "Audio", "key": "audio", "count": media_counts["audio"]},
            {"category": "Document", "key": "document", "count": media_counts["document"]},
        ],
        "status_distribution": [
            {"status": "VERIFIED", "count": verified},
            {"status": "SUSPICIOUS", "count": suspicious},
            {"status": "UNABLE TO VERIFY", "count": unable},
        ],
        "timeline": list(timeline_map.values())[-14:],
        "recent_analyses": [
            {
                "id": i["id"],
                "file_name": i["file_name"],
                "media_type": i["media_type"],
                "final_status": i["final_status"],
                "detection_status": (i.get("details") or {}).get("detection_status"),
                "ai_model_used": i["ai_model_used"],
                "model_prediction": i["model_prediction"],
                "confidence_score": i["confidence_score"],
                "inference_mode": i["inference_mode"],
                "is_sample_demo": i["is_sample_demo"],
                "created_at": i["created_at"],
            }
            for i in items[:8]
        ],
    }


def log_audit_event(
    *,
    user_id: str,
    action: str,
    summary: str,
    target_id: str | None = None,
) -> None:
    """Append an immutable chain-of-custody audit log entry."""
    created_at = now_iso()
    with _DB_LOCK, get_connection() as conn:
        conn.execute(
            """
            INSERT INTO audit_logs (user_id, action, target_id, summary, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, action, target_id, summary, created_at),
        )


def list_audit_logs(user_id: str, limit: int = 100) -> list[dict[str, Any]]:
    """Return recent chain-of-custody audit events for the given investigator."""
    with _DB_LOCK, get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, user_id, action, target_id, summary, created_at
            FROM audit_logs
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (user_id, max(1, min(limit, 500))),
        ).fetchall()
    return [dict(r) for r in rows]
