"""Cryptographic integrity, SHA-256 comparison, C2PA Content Credentials, and PDF signature verification."""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import re
from pathlib import Path
from typing import Any

import c2pa
from fastapi import HTTPException, status
from pyhanko.pdf_utils.reader import PdfFileReader
from pyhanko.sign.validation import SignatureCoverageLevel, validate_pdf_signature

logger = logging.getLogger("verifyx.integrity")

_SHA256_RE = re.compile(r"^[0-9a-fA-F]{64}$")


def compute_sha256(file_path: Path) -> str:
    """Stream-compute cryptographic SHA-256 hex digest of an isolated file."""
    digest = hashlib.sha256()
    with file_path.open("rb") as fp:
        for chunk in iter(lambda: fp.read(262144), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify_reference_hash(computed_sha256: str, reference_sha256: str | None) -> tuple[str | None, str]:
    """Validate optional user-supplied reference hash and perform constant-time comparison."""
    if not reference_sha256 or not reference_sha256.strip():
        return None, "no_reference"

    normalized = reference_sha256.strip().lower()
    if not _SHA256_RE.match(normalized):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reference SHA-256 digest must be a valid 64-character hexadecimal string.",
        )

    matched = hmac.compare_digest(computed_sha256.lower(), normalized)
    return normalized, ("matched" if matched else "mismatch")


def inspect_c2pa_credentials(file_path: Path, mime_type: str) -> dict[str, Any]:
    """Verify embedded Content Credentials / C2PA manifests via c2pa-python SDK."""
    result: dict[str, Any] = {
        "supported": True,
        "present": False,
        "verified": False,
        "status": "not_present",
        "claim_generator": None,
        "validation_state": None,
        "validation_errors": [],
        "summary": "No C2PA Content Credentials manifest found in asset.",
    }
    try:
        with file_path.open("rb") as stream:
            reader = c2pa.Reader.try_create(mime_type, stream)
            if reader is None:
                return result
            with reader:
                raw_json = reader.json()
                manifest_store = json.loads(raw_json) if raw_json else {}
                val_state = reader.get_validation_state()
                val_results = reader.get_validation_results() or {}
                active_label = manifest_store.get("active_manifest")
                manifests = manifest_store.get("manifests", {})
                active = manifests.get(active_label, {}) if active_label else {}
                generator = active.get("claim_generator") or active.get("claim_generator_info", [{}])[0].get("name")

                active_failures = (
                    val_results.get("activeManifest", {}).get("failure", [])
                    if isinstance(val_results, dict)
                    else []
                )
                is_valid = (
                    str(val_state or "").lower() in {"valid", "trusted"}
                    and len(active_failures) == 0
                )

                result.update(
                    {
                        "present": True,
                        "verified": is_valid,
                        "status": "verified" if is_valid else "validation_warning",
                        "claim_generator": generator,
                        "validation_state": val_state,
                        "validation_errors": [str(f) for f in active_failures][:5],
                        "summary": (
                            f"C2PA manifest validated (state={val_state}, generator={generator or 'Unknown'})."
                            if is_valid
                            else f"C2PA manifest present but validation reported issues (state={val_state})."
                        ),
                    }
                )
                return result
    except Exception as exc:
        err_msg = str(exc)
        if "not supported" in err_msg.lower() or "format" in err_msg.lower():
            result["supported"] = False
            result["status"] = "unsupported_format"
            result["summary"] = f"C2PA inspection not supported for MIME '{mime_type}'."
        else:
            result["status"] = "inspection_error"
            result["summary"] = f"C2PA check could not parse manifest: {err_msg[:140]}"
        return result


def inspect_pdf_signatures(file_path: Path) -> dict[str, Any]:
    """Inspect and cryptographically verify embedded PDF PKCS#7/CMS signatures via PyHanko."""
    if file_path.suffix.lower() != ".pdf":
        return {
            "present": False,
            "verified": False,
            "tampered_or_invalid": False,
            "status": "not_applicable",
            "signer": None,
            "summary": "Digital signature check applies to PDF documents.",
        }

    try:
        with file_path.open("rb") as fp:
            reader = PdfFileReader(fp, strict=False)
            sigs = list(reader.embedded_signatures)
            if not sigs:
                return {
                    "present": False,
                    "verified": False,
                    "tampered_or_invalid": False,
                    "status": "unsigned",
                    "signer": None,
                    "summary": "No embedded PKCS#7/CMS digital signatures present (unsigned PDF).",
                }

            details_list: list[dict[str, Any]] = []
            any_tampered = False
            all_intact_and_full = True
            primary_signer = None

            for emb_sig in sigs:
                sig_status = validate_pdf_signature(emb_sig)
                intact = bool(sig_status.intact)
                full_cov = sig_status.coverage == SignatureCoverageLevel.ENTIRE_FILE
                signer_name = None
                try:
                    if sig_status.signing_cert is not None:
                        signer_name = sig_status.signing_cert.subject.human_friendly
                except Exception:
                    signer_name = None

                if primary_signer is None and signer_name:
                    primary_signer = signer_name

                if not intact or not full_cov:
                    any_tampered = True
                    all_intact_and_full = False

                details_list.append(
                    {
                        "field_name": emb_sig.field_name,
                        "intact": intact,
                        "trust_valid": bool(sig_status.valid),
                        "full_file_coverage": full_cov,
                        "md_algorithm": sig_status.md_algorithm,
                        "signer": signer_name,
                        "signer_reported_dt": str(sig_status.signer_reported_dt)
                        if sig_status.signer_reported_dt
                        else None,
                    }
                )

            if all_intact_and_full and not any_tampered:
                return {
                    "present": True,
                    "verified": True,
                    "tampered_or_invalid": False,
                    "status": "intact",
                    "signer": primary_signer or "Embedded X.509 Certificate",
                    "signatures": details_list,
                    "summary": (
                        f"Cryptographic digest intact across entire document ByteRange "
                        f"({len(sigs)} signature(s); self-signed/local cert trust requires external CA policy)."
                    ),
                }

            return {
                "present": True,
                "verified": False,
                "tampered_or_invalid": True,
                "status": "invalid_or_modified",
                "signer": primary_signer,
                "signatures": details_list,
                "summary": (
                    "PDF signature cryptographic verification failed or document bytes were modified after signing."
                ),
            }
    except Exception as exc:
        logger.warning("PDF signature inspection error: %s", exc)
        return {
            "present": False,
            "verified": False,
            "tampered_or_invalid": False,
            "status": "inspection_error",
            "signer": None,
            "summary": f"Could not inspect PDF signatures cleanly: {str(exc)[:140]}",
        }


def run_integrity_checks(
    file_path: Path,
    mime_type: str,
    reference_sha256: str | None = None,
) -> dict[str, Any]:
    """Compute SHA-256, check reference hash, verify C2PA credentials, and verify PDF signatures."""
    sha256_hash = compute_sha256(file_path)
    normalized_ref, match_status = verify_reference_hash(sha256_hash, reference_sha256)
    c2pa_info = inspect_c2pa_credentials(file_path, mime_type)
    pdf_sig_info = inspect_pdf_signatures(file_path)

    return {
        "sha256_hash": sha256_hash,
        "reference_sha256": normalized_ref,
        "hash_match_status": match_status,
        "c2pa": c2pa_info,
        "pdf_signature": pdf_sig_info,
    }
