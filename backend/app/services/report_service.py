"""Executive forensic PDF report generator using ReportLab."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.config import REPORT_DIR

_DARK_NAVY = colors.HexColor("#080D19")
_PANEL_BLUE = colors.HexColor("#131E30")
_CYAN = colors.HexColor("#0094B8")
_ROYAL = colors.HexColor("#3867FF")
_SLATE = colors.HexColor("#334155")
_BORDER = colors.HexColor("#CBD5E1")
_LIGHT_BG = colors.HexColor("#F8FAFC")

_STATUS_COLOR = {
    "VERIFIED": colors.HexColor("#0E9F6E"),
    "SUSPICIOUS": colors.HexColor("#E02424"),
    "UNABLE TO VERIFY": colors.HexColor("#C27803"),
}


def generate_forensic_pdf_report(record: dict[str, Any], investigator: dict[str, Any]) -> Path:
    """Create a structured PDF dossier from an actual persisted analysis record."""
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = (REPORT_DIR / f"VerifyX_Report_{record['id']}.pdf").resolve()

    doc = SimpleDocTemplate(
        str(out_path),
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"VerifyX Forensic Dossier - {record['id']}",
        author="VerifyX Digital Forensics Platform",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "VXTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=18,
        textColor=colors.white,
        spaceAfter=2,
    )
    subtitle_style = ParagraphStyle(
        "VXSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        textColor=colors.HexColor("#BAE6FD"),
    )
    section_style = ParagraphStyle(
        "VXSection",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11.5,
        textColor=_DARK_NAVY,
        spaceBefore=10,
        spaceAfter=5,
    )
    body_style = ParagraphStyle(
        "VXBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.2,
        leading=13.5,
        textColor=_SLATE,
    )
    mono_style = ParagraphStyle(
        "VXMono",
        parent=styles["Normal"],
        fontName="Courier",
        fontSize=8.3,
        leading=11.5,
        textColor=_DARK_NAVY,
    )

    elements: list[Any] = []

    # Header Banner
    banner = Table(
        [
            [
                Paragraph("VERIFYX // DIGITAL FORENSIC ASSESSMENT REPORT", title_style),
            ],
            [
                Paragraph(
                    f"Trust What You See. Verify What You Share.  |  Report ID: {record['id']}  |  Generated: {record['created_at']}",
                    subtitle_style,
                )
            ],
        ],
        colWidths=[178 * mm],
    )
    banner.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), _DARK_NAVY),
                ("TOPPADDING", (0, 0), (-1, 0), 10),
                ("BOTTOMPADDING", (0, 1), (-1, 1), 10),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("LINEBELOW", (0, 1), (-1, 1), 2, _CYAN),
            ]
        )
    )
    elements.append(banner)
    elements.append(Spacer(1, 8))

    # Final Assessment Summary Box
    status_val = record["final_status"]
    status_color = _STATUS_COLOR.get(status_val, _SLATE)
    verdict_tbl = Table(
        [
            [
                Paragraph(
                    f"<b>FINAL ASSESSMENT:</b> <font color='{status_color.hexval()}'><b>{status_val}</b></font>",
                    body_style,
                ),
                Paragraph(
                    f"<b>INFERENCE MODE:</b> {record['inference_mode']}  |  <b>TIME:</b> {record['processing_time_ms']} ms",
                    body_style,
                ),
            ],
            [
                Paragraph(record["status_reason"], body_style),
                "",
            ],
        ],
        colWidths=[108 * mm, 70 * mm],
    )
    verdict_tbl.setStyle(
        TableStyle(
            [
                ("SPAN", (0, 1), (1, 1)),
                ("BACKGROUND", (0, 0), (-1, -1), _LIGHT_BG),
                ("BOX", (0, 0), (-1, -1), 1, status_color),
                ("LINEBEFORE", (0, 0), (0, -1), 4, status_color),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    elements.append(verdict_tbl)

    # Evidence & Cryptographic Identity Table
    elements.append(Paragraph("1. Evidence Profile & Cryptographic Integrity", section_style))
    conf_str = (
        f"{record['confidence_score']:.2f}%"
        if record.get("confidence_score") is not None
        else "N/A"
    )
    details = record.get("details") or {}
    det_status = details.get("detection_status")
    model_agreement = (details.get("model_agreement") or {}).get("label")
    meta_rows = [
        ["File Name", Paragraph(record["file_name"], body_style), "Media Category", record["media_type"].upper()],
        ["MIME / Extension", f"{record['mime_type']} ({record['file_extension']})", "File Size", f"{record['file_size_bytes']:,} bytes"],
        ["Investigator", f"{investigator['full_name']} (@{investigator['username']})", "Organization", investigator["organization"]],
        ["SHA-256 Digest", Paragraph(record["sha256_hash"], mono_style), "Reference Match", record["hash_match_status"].upper()],
        ["AI Model Used", Paragraph(record["ai_model_used"], body_style), "Model Prediction", f"{record['model_prediction']} ({conf_str})"],
    ]
    if det_status:
        meta_rows.append(
            ["AI Classification", Paragraph(f"<b>{det_status}</b>", body_style), "Model Agreement", Paragraph(model_agreement or "Evaluated", body_style)]
        )
    info_tbl = Table(meta_rows, colWidths=[34 * mm, 68 * mm, 32 * mm, 44 * mm])
    info_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EEF2FF")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#EEF2FF")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("TEXTCOLOR", (0, 0), (-1, -1), _DARK_NAVY),
                ("GRID", (0, 0), (-1, -1), 0.5, _BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(info_tbl)

    # Suspicious & Forensic Indicators
    elements.append(Paragraph("2. Forensic Indicators & Findings", section_style))
    indicators = record.get("indicators") or []
    if indicators:
        ind_rows = [["Severity", "Category", "Indicator", "Technical Finding"]]
        for ind in indicators:
            ind_rows.append(
                [
                    ind["severity"].upper(),
                    ind["category"].replace("_", " ").upper(),
                    Paragraph(ind["title"], body_style),
                    Paragraph(ind["detail"], body_style),
                ]
            )
        ind_tbl = Table(ind_rows, colWidths=[20 * mm, 26 * mm, 45 * mm, 87 * mm])
        ind_tbl.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), _PANEL_BLUE),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.2),
                    ("GRID", (0, 0), (-1, -1), 0.5, _BORDER),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        elements.append(ind_tbl)
    else:
        elements.append(
            Paragraph(
                "No suspicious indicators or manipulation flags were triggered during automated inspection.",
                body_style,
            )
        )

    # Provenance & Metadata Summary
    elements.append(Paragraph("3. Metadata & Content Credentials Verification", section_style))
    creds = record.get("credentials") or {}
    c2pa = creds.get("c2pa") or {}
    pdf_sig = creds.get("pdf_signature") or {}
    cred_summary = (
        f"<b>C2PA Content Credentials:</b> {c2pa.get('status', 'not_present')} "
        f"({c2pa.get('summary', 'No C2PA manifest detected.')})<br/>"
        f"<b>Digital Signature (PDF PKCS#7):</b> {pdf_sig.get('status', 'not_applicable')} "
        f"({pdf_sig.get('summary', 'Not applicable or none present.')})"
    )
    elements.append(Paragraph(cred_summary, body_style))
    elements.append(Spacer(1, 4))

    meta_items = [
        f"<b>{k}:</b> {str(v)[:160]}"
        for k, v in (record.get("metadata") or {}).items()
        if v not in (None, "", [], {}) and k != "exif_sample"
    ]
    if meta_items:
        elements.append(Paragraph(" • ".join(meta_items[:14]), body_style))

    # Technical Explanation
    elements.append(Paragraph("4. Technical Explanation", section_style))
    elements.append(Paragraph(record["technical_explanation"], body_style))

    # Limitations & Legal Disclaimer
    elements.append(Paragraph("5. Model Limitations & Forensic Disclaimers", section_style))
    for lim in record.get("limitations") or []:
        elements.append(Paragraph(f"• {lim}", body_style))

    elements.append(Spacer(1, 6))
    disclaimer_box = Table(
        [
            [
                Paragraph(
                    "<b>LEGAL & INVESTIGATIVE NOTICE:</b> Automated AI predictions, heuristic pixel/acoustic metrics, "
                    "and metadata inspections generated by VerifyX are supporting investigative indicators only. They do NOT "
                    "constitute definitive proof of authenticity or fabrication for legal or judicial proceedings without "
                    "corroborating chain-of-custody and qualified human forensic examination.",
                    body_style,
                )
            ]
        ],
        colWidths=[178 * mm],
    )
    disclaimer_box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#FEF3C7")),
                ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor("#D97706")),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    elements.append(disclaimer_box)

    doc.build(elements)
    return out_path
