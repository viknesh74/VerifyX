"""Authenticity assessment engine combining AI indicators and cryptographic integrity cleanly."""

from __future__ import annotations

from typing import Any

from app.schemas.analysis import FinalStatus, IndicatorItem


def compute_authenticity_assessment(
    *,
    media_type: str,
    integrity: dict[str, Any],
    metadata: dict[str, Any],
    ai_result: dict[str, Any],
    extra_indicators: list[IndicatorItem] | None = None,
) -> dict[str, Any]:
    """
    Evaluate evidence into VERIFIED, SUSPICIOUS, or UNABLE TO VERIFY.

    Crucial forensic principle:
    - AI/manipulation detection and cryptographic provenance are evaluated separately.
    - Missing metadata or missing signatures never automatically mark a file as fake.
    - An AI-generated file may have intact cryptographic provenance, or vice versa.
    - Unrelated confidence probabilities are never merged into a misleading composite score.
    """
    indicators: list[IndicatorItem] = list(extra_indicators or [])

    # 1. Cryptographic Integrity Checks
    hash_status = integrity.get("hash_match_status", "no_reference")
    if hash_status == "matched":
        indicators.append(
            IndicatorItem(
                code="HASH_MATCH",
                category="integrity",
                severity="info",
                title="Trusted Reference SHA-256 Match",
                detail="Uploaded file matches the supplied trusted SHA-256 reference hash identically.",
            )
        )
    elif hash_status == "mismatch":
        indicators.append(
            IndicatorItem(
                code="HASH_MISMATCH",
                category="integrity",
                severity="high",
                title="Reference SHA-256 Hash Mismatch",
                detail="Computed SHA-256 digest differs from the supplied reference hash, indicating modification or a different file.",
            )
        )

    # 2. Content Credentials (C2PA)
    c2pa_info = integrity.get("c2pa", {})
    c2pa_verified = bool(c2pa_info.get("verified"))
    if c2pa_verified:
        indicators.append(
            IndicatorItem(
                code="C2PA_VALID",
                category="provenance",
                severity="info",
                title="C2PA Content Credentials Verified",
                detail=(
                    f"Cryptographic C2PA manifest detected from generator/signer: "
                    f"{c2pa_info.get('claim_generator') or 'Verified Signer'}."
                ),
            )
        )
    elif c2pa_info.get("validation_errors"):
        indicators.append(
            IndicatorItem(
                code="C2PA_INVALID",
                category="provenance",
                severity="high",
                title="C2PA Content Credential Validation Warning",
                detail="C2PA manifest data was present but failed cryptographic validation or was tampered.",
            )
        )

    # 3. PDF Digital Signature Checks
    pdf_sig = integrity.get("pdf_signature", {})
    pdf_sig_verified = bool(pdf_sig.get("verified"))
    if pdf_sig.get("present"):
        if pdf_sig_verified:
            indicators.append(
                IndicatorItem(
                    code="PDF_SIG_INTACT",
                    category="provenance",
                    severity="info",
                    title="PDF Digital Signature Integrity Verified",
                    detail=(
                        f"Embedded PKCS#7/CMS signature intact across full document ByteRange "
                        f"(Signer: {pdf_sig.get('signer') or 'Embedded Certificate'})."
                    ),
                )
            )
        elif pdf_sig.get("tampered_or_invalid"):
            indicators.append(
                IndicatorItem(
                    code="PDF_SIG_INVALID",
                    category="integrity",
                    severity="high",
                    title="PDF Signature Integrity Failure / Post-Signing Edit",
                    detail=pdf_sig.get("summary")
                    or "Embedded PDF digital signature failed validation or does not cover the full file.",
                )
            )

    # 4. Metadata AI Software Markers
    ai_markers = metadata.get("ai_software_markers") or []
    if ai_markers:
        indicators.append(
            IndicatorItem(
                code="METADATA_AI_SOFTWARE",
                category="metadata",
                severity="medium",
                title="Generative Software Signature in Metadata",
                detail=f"Metadata contains references to generative AI tooling: {', '.join(ai_markers)}.",
            )
        )

    # 5. AI Model Signal Assessment (kept strictly independent of hash/signature)
    ai_flagged = bool(ai_result.get("is_suspicious_ai"))
    ai_inconclusive = bool(ai_result.get("is_inconclusive"))
    ai_pred = ai_result.get("prediction", "Unavailable")
    ai_conf = ai_result.get("confidence_score")
    inference_mode = ai_result.get("inference_mode", "live_model")

    # Determine warning flags
    has_high_integrity_failure = (
        hash_status == "mismatch"
        or bool(c2pa_info.get("validation_errors"))
        or bool(pdf_sig.get("tampered_or_invalid"))
    )
    has_high_or_medium_manipulation = ai_flagged or any(
        ind.severity in {"high", "medium"} for ind in indicators
    )

    provenance_verified = (
        hash_status == "matched" or c2pa_verified or pdf_sig_verified
    )

    if has_high_integrity_failure or has_high_or_medium_manipulation:
        final_status: FinalStatus = "SUSPICIOUS"
        reasons = []
        if hash_status == "mismatch":
            reasons.append("reference SHA-256 hash mismatch")
        if pdf_sig.get("tampered_or_invalid"):
            reasons.append("invalid or broken PDF digital signature coverage")
        if c2pa_info.get("validation_errors"):
            reasons.append("C2PA credential validation failure")
        if ai_flagged:
            conf_str = f" ({ai_conf:.1f}% calibrated confidence)" if ai_conf is not None else ""
            reasons.append(f"automated AI detector flagged '{ai_pred}'{conf_str}")
        if ai_markers:
            reasons.append(f"metadata references AI software ({', '.join(ai_markers)})")
        for ind in indicators:
            if ind.severity in {"high", "medium"} and ind.code not in {
                "HASH_MISMATCH",
                "PDF_SIG_INVALID",
                "C2PA_INVALID",
                "METADATA_AI_SOFTWARE",
            }:
                reasons.append(ind.title.lower())
        status_reason = (
            "One or more credible manipulation or integrity warning indicators were detected: "
            + "; ".join(reasons)
            + "."
        )
    elif provenance_verified and not ai_inconclusive:
        final_status = "VERIFIED"
        provenance_sources = []
        if hash_status == "matched":
            provenance_sources.append("trusted reference SHA-256 hash match")
        if c2pa_verified:
            provenance_sources.append("verified C2PA Content Credentials")
        if pdf_sig_verified:
            provenance_sources.append("intact embedded PDF digital signature")
        status_reason = (
            "Authenticity and integrity are supported by "
            + " and ".join(provenance_sources)
            + ", with no manipulation warning indicators detected."
        )
    elif provenance_verified and ai_inconclusive:
        final_status = "UNABLE TO VERIFY"
        status_reason = ai_result.get("inconclusive_reason") or (
            "Cryptographic integrity/provenance passed, but the automated AI detector returned INCONCLUSIVE "
            "(note: an AI-generated file can preserve valid SHA-256 or export signatures). Manual forensic review recommended."
        )
    else:
        final_status = "UNABLE TO VERIFY"
        if inference_mode == "analysis_failed":
            status_reason = ai_result.get("inconclusive_reason") or (
                f"Automated {media_type} AI detection failed; per forensic policy this file is never marked authentic without working verification."
            )
        elif inference_mode == "demo_mode":
            status_reason = (
                "Automated AI weights were unavailable (demo fallback) and no cryptographic provenance "
                "(trusted reference hash, valid C2PA manifest, or intact PDF signature) was present."
            )
        elif ai_inconclusive:
            status_reason = ai_result.get("inconclusive_reason") or (
                f"Automated {media_type} classification was INCONCLUSIVE due to low resolution, compression degradation, "
                "or conflicting detector outputs, and no cryptographic provenance (C2PA, digital signature, or reference SHA-256) was present."
            )
        else:
            det_status = (ai_result.get("details") or {}).get("detection_status")
            prefix = (
                f"AI classification: {det_status} ({ai_conf:.1f}% calibrated confidence)."
                if det_status and ai_conf is not None
                else f"Automated {media_type} analysis did not flag synthetic manipulation."
            )
            status_reason = (
                f"{prefix} No cryptographic provenance (C2PA credentials, embedded digital signature, or trusted reference SHA-256) "
                "was present to independently prove origin. Absence of provenance signatures does not mean the file is fake."
            )

    explanation_parts = [
        f"Final Assessment: {final_status}.",
        f"Cryptographic Integrity: SHA-256 computed ({integrity.get('sha256_hash', '')[:16]}...); reference comparison = {hash_status}.",
        f"Provenance Credentials: C2PA verified={c2pa_verified}; PDF signature verified={pdf_sig_verified}.",
        f"AI / Forensic Signal: Model '{ai_result.get('model_used', 'N/A')}' returned '{ai_pred}'"
        + (f" ({ai_conf:.1f}% confidence)." if ai_conf is not None else "."),
    ]
    if final_status == "SUSPICIOUS" and provenance_verified:
        explanation_parts.append(
            "Note: Cryptographic provenance confirms integrity since signing/export, while AI/forensic models detected synthetic or manipulated characteristics (an AI-generated asset can remain unmodified after creation)."
        )

    return {
        "final_status": final_status,
        "status_reason": status_reason,
        "indicators": indicators,
        "technical_explanation": " ".join(explanation_parts),
    }
