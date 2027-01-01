"""Comprehensive End-to-End Integration & Forensic Verification Suite for VerifyX."""

from __future__ import annotations

import hashlib
import io
import os
import subprocess
import sys
import tempfile
import urllib.request
import uuid
import wave
from datetime import datetime, timedelta, timezone
from pathlib import Path

import cv2
import imageio_ffmpeg
import numpy as np
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw, ImageFont
from pyhanko.pdf_utils.incremental_writer import IncrementalPdfFileWriter
from pyhanko.sign import signers
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402


def _create_signed_and_tampered_pdfs(tmpdir: Path) -> tuple[Path, Path, Path]:
    """Create unsigned PDF, valid PKCS#7 signed PDF, and post-signing tampered PDF."""
    unsigned_path = tmpdir / "unsigned_notice.pdf"
    signed_path = tmpdir / "signed_notice.pdf"
    tampered_path = tmpdir / "tampered_notice.pdf"

    c = canvas.Canvas(str(unsigned_path), pagesize=letter)
    c.setFont("Helvetica-Bold", 16)
    c.drawString(72, 720, "DUBAI POLICE DEEPFAKEX CHALLENGE - OFFICIAL TEST DOCUMENT")
    c.setFont("Helvetica", 12)
    c.drawString(72, 690, "VerifyX Cryptographic & OCR Integrity Verification Sample.")
    c.drawString(72, 670, "Case Reference: VX-TEST-2026-001. Do not alter after signing.")
    c.save()

    # Generate self-signed RSA key & cert for PyHanko signing test
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    subject = issuer = x509.Name(
        [
            x509.NameAttribute(NameOID.COUNTRY_NAME, "AE"),
            x509.NameAttribute(NameOID.ORGANIZATION_NAME, "VerifyX Test Authority"),
            x509.NameAttribute(NameOID.COMMON_NAME, "VerifyX Forensic Test Signer"),
        ]
    )
    now = datetime.now(timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(issuer)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now - timedelta(days=1))
        .not_valid_after(now + timedelta(days=30))
        .sign(key, hashes.SHA256())
    )

    key_pem = tmpdir / "signer_key.pem"
    cert_pem = tmpdir / "signer_cert.pem"
    key_pem.write_bytes(
        key.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption(),
        )
    )
    cert_pem.write_bytes(cert.public_bytes(serialization.Encoding.PEM))

    signer = signers.SimpleSigner.load(str(key_pem), str(cert_pem))
    with unsigned_path.open("rb") as inf:
        w = IncrementalPdfFileWriter(inf, strict=False)
        out = signers.sign_pdf(
            w,
            signers.PdfSignatureMetadata(field_name="VerifyXSig1"),
            signer=signer,
        )
        signed_bytes = out.getvalue()
    signed_path.write_bytes(signed_bytes)

    # Tamper bytes inside signed PDF after signing (append incremental comment / alter content)
    tampered_bytes = signed_bytes + b"\n% post-signing unauthorized byte modification\n"
    tampered_path.write_bytes(tampered_bytes)

    return unsigned_path, signed_path, tampered_path


def _create_document_scan_png(tmpdir: Path) -> Path:
    """Create crisp text PNG document image for Tesseract OCR verification."""
    img = Image.new("RGB", (900, 340), color=(248, 250, 252))
    draw = ImageDraw.Draw(img)
    font = ImageFont.load_default()
    draw.text((40, 40), "VERIFYX DIGITAL FORENSIC CASE RECORD 2026", fill=(15, 23, 42), font=font)
    draw.text((40, 90), "DUBAI POLICE EVIDENCE HASH VERIFICATION TEST", fill=(15, 23, 42), font=font)
    draw.text((40, 140), "OCR ENGINE CHECK PASSED SUCCESSFULLY", fill=(15, 23, 42), font=font)
    # Upscale cleanly so default bitmap font is huge and crisp for Tesseract
    big = img.resize((1800, 680), resample=Image.Resampling.NEAREST)
    out = tmpdir / "doc_scan.png"
    big.save(out, format="PNG")
    return out


def _create_test_video(tmpdir: Path, base_img: Path) -> Path:
    """Create valid MP4 video clip from frames via OpenCV + ffmpeg."""
    out_mp4 = tmpdir / "sample_clip.mp4"
    raw_avi = tmpdir / "sample_raw.avi"
    frame_img = cv2.imread(str(base_img))
    if frame_img is None:
        frame_img = np.zeros((360, 480, 3), dtype=np.uint8)
        cv2.circle(frame_img, (240, 180), 90, (200, 180, 160), -1)
    else:
        frame_img = cv2.resize(frame_img, (480, 360))

    writer = cv2.VideoWriter(str(raw_avi), cv2.VideoWriter_fourcc(*"MJPG"), 10.0, (480, 360))
    for i in range(30):
        shifted = np.roll(frame_img, shift=i * 2, axis=1)
        writer.write(shifted)
    writer.release()

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.run(
        [ffmpeg_exe, "-y", "-i", str(raw_avi), "-c:v", "libx264", "-pix_fmt", "yuv420p", str(out_mp4)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
        timeout=30,
    )
    return out_mp4


def _create_synthetic_speech_samples(tmpdir: Path, sample_mp4: Path) -> tuple[Path, Path, Path, Path, Path]:
    """Generate real synthetic TTS speech WAV, MP3, M4A, OGG, and an AV MP4 container."""
    wav_path = tmpdir / "synthetic_tts.wav"
    mp3_path = tmpdir / "synthetic_tts.mp3"
    m4a_path = tmpdir / "synthetic_tts.m4a"
    ogg_path = tmpdir / "synthetic_tts.ogg"
    av_mp4_path = tmpdir / "synthetic_speech_clip.mp4"

    ps_script = (
        "Add-Type -AssemblyName System.Speech; "
        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
        f"$s.SetOutputToWaveFile('{str(wav_path)}'); "
        "$s.Speak('VerifyX automated forensic inspection confirming synthetic speech pipeline test.'); "
        "$s.Dispose()"
    )
    res = subprocess.run(
        ["powershell", "-NoProfile", "-Command", ps_script],
        capture_output=True,
        text=True,
        timeout=20,
    )
    if res.returncode != 0 or not wav_path.exists():
        # Fallback sine + speech-like harmonic WAV if SAPI unavailable
        sr = 16000
        t = np.linspace(0, 2.5, int(sr * 2.5), endpoint=False)
        sig = 0.4 * np.sin(2 * np.pi * 220 * t) + 0.2 * np.sin(2 * np.pi * 440 * t)
        pcm = (sig * 32767).astype(np.int16)
        with wave.open(str(wav_path), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(pcm.tobytes())

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.run(
        [ffmpeg_exe, "-y", "-i", str(wav_path), "-b:a", "128k", str(mp3_path)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
        timeout=20,
    )
    subprocess.run(
        [ffmpeg_exe, "-y", "-i", str(wav_path), "-c:a", "aac", "-b:a", "128k", str(m4a_path)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
        timeout=20,
    )
    subprocess.run(
        [ffmpeg_exe, "-y", "-i", str(wav_path), "-c:a", "libvorbis", str(ogg_path)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
        timeout=20,
    )
    subprocess.run(
        [
            ffmpeg_exe,
            "-y",
            "-stream_loop",
            "-1",
            "-i",
            str(sample_mp4),
            "-i",
            str(wav_path),
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-shortest",
            str(av_mp4_path),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
        timeout=20,
    )
    return wav_path, mp3_path, m4a_path, ogg_path, av_mp4_path


def _create_vlc_samples(tmpdir: Path, sample_mp4: Path, speech_wav: Path) -> tuple[dict[str, Path], dict[str, Path]]:
    """Create representative VLC-compatible video and audio container fixtures via FFmpeg."""
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    vlc_videos: dict[str, Path] = {}
    video_specs = [
        ("MKV", tmpdir / "vlc_sample.mkv", ["-c:v", "libx264", "-c:a", "aac"]),
        ("FLV", tmpdir / "vlc_sample.flv", ["-c:v", "flv", "-c:a", "mp3", "-ar", "22050"]),
        ("WMV", tmpdir / "vlc_sample.wmv", ["-c:v", "wmv2", "-c:a", "wmav2"]),
        ("TS", tmpdir / "vlc_sample.ts", ["-c:v", "mpeg2video", "-c:a", "mp2"]),
        ("MPG", tmpdir / "vlc_sample.mpg", ["-r", "25", "-c:v", "mpeg1video", "-c:a", "mp2"]),
    ]
    for label, out_path, codec_args in video_specs:
        subprocess.run(
            [
                ffmpeg_exe,
                "-y",
                "-stream_loop",
                "-1",
                "-i",
                str(sample_mp4),
                "-i",
                str(speech_wav),
                *codec_args,
                "-shortest",
                str(out_path),
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
            timeout=30,
        )
        vlc_videos[label] = out_path

    vlc_audios: dict[str, Path] = {}
    audio_specs = [
        ("OPUS", tmpdir / "vlc_sample.opus", ["-c:a", "libopus"]),
        ("WMA", tmpdir / "vlc_sample.wma", ["-c:a", "wmav2"]),
        ("AIFF", tmpdir / "vlc_sample.aiff", ["-c:a", "pcm_s16be"]),
        ("AMR", tmpdir / "vlc_sample.amr", ["-c:a", "libopencore_amrnb", "-ar", "8000", "-ac", "1"]),
    ]
    for label, out_path, codec_args in audio_specs:
        subprocess.run(
            [ffmpeg_exe, "-y", "-i", str(speech_wav), *codec_args, str(out_path)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
            timeout=20,
        )
        vlc_audios[label] = out_path
    return vlc_videos, vlc_audios


def run_suite() -> None:
    created_ids_user_a: list[str] = []

    with tempfile.TemporaryDirectory() as tmp_str:
        tmpdir = Path(tmp_str)

        # Download real sample photo for genuine image test
        photo_path = tmpdir / "real_tiger.jpg"
        try:
            urllib.request.urlretrieve(
                "https://huggingface.co/datasets/mishig/sample_images/resolve/main/tiger.jpg",
                str(photo_path),
            )
        except Exception:
            Image.new("RGB", (512, 512), color=(45, 90, 120)).save(photo_path, format="JPEG")

        # Create synthetic AI-pattern image for AI detector test
        ai_test_img = tmpdir / "synthetic_grid.png"
        arr = np.zeros((512, 512, 3), dtype=np.uint8)
        for y in range(512):
            for x in range(512):
                arr[y, x] = [(x * 3) % 255, (y * 5) % 255, ((x ^ y) * 2) % 255]
        Image.fromarray(arr).save(ai_test_img, format="PNG")

        unsigned_pdf, signed_pdf, tampered_pdf = _create_signed_and_tampered_pdfs(tmpdir)
        doc_scan_png = _create_document_scan_png(tmpdir)
        sample_mp4 = _create_test_video(tmpdir, photo_path)
        speech_wav, speech_mp3, speech_m4a, speech_ogg, speech_mp4 = _create_synthetic_speech_samples(tmpdir, sample_mp4)
        vlc_videos, vlc_audios = _create_vlc_samples(tmpdir, sample_mp4, speech_wav)

        with TestClient(app) as client:
            print("1. Checking /api/health...")
            r = client.get("/api/health")
            assert r.status_code == 200, r.text
            health = r.json()
            assert health["status"] == "ok"
            assert health["tools"]["tesseract_ocr"] == "available", health
            assert health["tools"]["ffmpeg"] == "available", health
            print("   Health OK:", health["tools"])

            print("2. Checking auth enforcement & user isolation...")
            assert client.get("/api/dashboard/statistics").status_code == 401
            assert client.get("/api/analysis/history").status_code == 401

            ua_name = f"e2e_a_{uuid.uuid4().hex[:6]}"
            ub_name = f"e2e_b_{uuid.uuid4().hex[:6]}"
            r_a = client.post(
                "/api/auth/register",
                json={
                    "username": ua_name,
                    "email": f"{ua_name}@verifyx.local",
                    "full_name": "E2E Investigator A",
                    "organization": "Dubai Forensics Lab",
                    "role": "Forensic Investigator",
                    "password": "StrongPassword!2026",
                },
            )
            assert r_a.status_code == 201, r_a.text
            token_a = r_a.json()["access_token"]
            hdr_a = {"Authorization": f"Bearer {token_a}"}

            # Bad login test
            r_bad = client.post(
                "/api/auth/login",
                json={"identifier": ua_name, "password": "WrongPassword"},
            )
            assert r_bad.status_code == 401

            r_b = client.post(
                "/api/auth/register",
                json={
                    "username": ub_name,
                    "email": f"{ub_name}@verifyx.local",
                    "full_name": "E2E Investigator B",
                    "organization": "External Unit",
                    "role": "Cybercrime Analyst",
                    "password": "StrongPassword!2026",
                },
            )
            assert r_b.status_code == 201, r_b.text
            token_b = r_b.json()["access_token"]
            hdr_b = {"Authorization": f"Bearer {token_b}"}

            print("3. Testing Genuine Image (without ref hash -> UNABLE TO VERIFY & with ref hash -> VERIFIED & mismatch -> SUSPICIOUS)...")
            photo_sha = hashlib.sha256(photo_path.read_bytes()).hexdigest()
            with photo_path.open("rb") as fp:
                r_img1 = client.post("/api/analyze/image", headers=hdr_a, files={"file": ("tiger.jpg", fp, "image/jpeg")})
            assert r_img1.status_code == 200, r_img1.text
            d_img1 = r_img1.json()
            created_ids_user_a.append(d_img1["id"])
            assert d_img1["sha256_hash"] == photo_sha
            assert d_img1["inference_mode"] == "live_model"
            assert d_img1["details"]["detection_status"] == "AUTHENTIC LIKELY", d_img1["details"]
            assert len(d_img1["details"].get("model_breakdown", [])) == 3
            print(f"   Photo without ref hash: det={d_img1['details']['detection_status']}, prov={d_img1['final_status']}, pred={d_img1['model_prediction']} ({d_img1['confidence_score']}%)")

            with photo_path.open("rb") as fp:
                r_img_ref = client.post(
                    "/api/analyze/image",
                    headers=hdr_a,
                    files={"file": ("tiger.jpg", fp, "image/jpeg")},
                    data={"reference_sha256": photo_sha},
                )
            assert r_img_ref.status_code == 200, r_img_ref.text
            d_img_ref = r_img_ref.json()
            created_ids_user_a.append(d_img_ref["id"])
            assert d_img_ref["hash_match_status"] == "matched"
            assert d_img_ref["final_status"] == "VERIFIED", d_img_ref

            with photo_path.open("rb") as fp:
                r_img_mis = client.post(
                    "/api/analyze/image",
                    headers=hdr_a,
                    files={"file": ("tiger.jpg", fp, "image/jpeg")},
                    data={"reference_sha256": "0" * 64},
                )
            assert r_img_mis.status_code == 200, r_img_mis.text
            d_img_mis = r_img_mis.json()
            created_ids_user_a.append(d_img_mis["id"])
            assert d_img_mis["hash_match_status"] == "mismatch"
            assert d_img_mis["final_status"] == "SUSPICIOUS"

            print("4. Testing Synthetic Image, Deepfake Face, Low-Res & Corrupt JPEG Classification...")
            with ai_test_img.open("rb") as fp:
                r_ai = client.post("/api/analyze/image", headers=hdr_a, files={"file": ("synthetic_grid.png", fp, "image/png")})
            assert r_ai.status_code == 200, r_ai.text
            d_ai = r_ai.json()
            created_ids_user_a.append(d_ai["id"])
            assert "ela_heatmap_b64" in d_ai["details"]
            assert d_ai["details"]["detection_status"] == "AI GENERATED", d_ai["details"]
            assert len(d_ai["details"].get("model_breakdown", [])) == 3, d_ai["details"]
            assert d_ai["details"].get("model_agreement", {}).get("label"), d_ai["details"]
            print(f"   Synthetic image: status={d_ai['details']['detection_status']}, pred={d_ai['model_prediction']} ({d_ai['confidence_score']}%)")

            # Low-res thumbnail check -> INCONCLUSIVE with clear low_resolution_flag explanation
            low_res_img = tmpdir / "low_res_thumb.png"
            Image.fromarray(arr).resize((160, 160)).save(low_res_img, format="PNG")
            with low_res_img.open("rb") as fp:
                r_low = client.post("/api/analyze/image", headers=hdr_a, files={"file": ("low_res_thumb.png", fp, "image/png")})
            assert r_low.status_code == 200, r_low.text
            d_low = r_low.json()
            created_ids_user_a.append(d_low["id"])
            assert d_low["details"]["low_resolution_flag"] is True, d_low["details"]
            assert d_low["details"]["low_resolution_explanation"], d_low["details"]
            assert d_low["details"]["detection_status"] in {"INCONCLUSIVE", "AI GENERATED"}
            print(f"   Low-res thumbnail: status={d_low['details']['detection_status']}, pred={d_low['model_prediction']}")

            # Corrupt JPEG bytes -> ANALYSIS FAILED (never AUTHENTIC LIKELY)
            r_corrupt = client.post(
                "/api/analyze/image",
                headers=hdr_a,
                files={"file": ("corrupt_camera.jpg", io.BytesIO(b"\xff\xd8\xff\xe0\x00\x10JFIF_TRUNCATED_CORRUPT"), "image/jpeg")},
            )
            assert r_corrupt.status_code == 200, r_corrupt.text
            d_corrupt = r_corrupt.json()
            created_ids_user_a.append(d_corrupt["id"])
            assert d_corrupt["details"]["detection_status"] == "ANALYSIS FAILED", d_corrupt["details"]
            assert d_corrupt["final_status"] == "UNABLE TO VERIFY"
            assert d_corrupt["confidence_score"] is None
            print(f"   Corrupt JPEG: status={d_corrupt['details']['detection_status']}, prov={d_corrupt['final_status']}")

            print("5. Testing Video Frame Extraction & Timeline (MP4 + VLC containers: MKV, FLV, WMV, TS, MPG)...")
            video_cases = [("MP4", sample_mp4, "video/mp4")] + [
                (label, vpath, "application/octet-stream") for label, vpath in vlc_videos.items()
            ]
            for vlabel, vpath, vmime in video_cases:
                with vpath.open("rb") as fp:
                    r_vid = client.post("/api/analyze/video", headers=hdr_a, files={"file": (vpath.name, fp, vmime)})
                assert r_vid.status_code == 200, f"{vlabel}: {r_vid.text}"
                d_vid = r_vid.json()
                created_ids_user_a.append(d_vid["id"])
                assert d_vid["details"]["frames_analyzed"] >= 1, f"{vlabel}: {d_vid}"
                assert d_vid["inference_mode"] == "live_model", f"{vlabel}: {d_vid}"
                print(
                    f"   Video ({vlabel}): frames={d_vid['details']['frames_analyzed']}, "
                    f"status={d_vid['final_status']}, pred={d_vid['model_prediction']}"
                )

            print("6. Testing Audio Synthetic Speech Detection (WAV, MP3, M4A, OGG, VLC Audio + Container Demux)...")
            audio_cases = [
                ("WAV", speech_wav, "audio/wav", False),
                ("MP3", speech_mp3, "audio/mpeg", False),
                ("M4A", speech_m4a, "audio/mp4", False),
                ("OGG", speech_ogg, "audio/ogg", False),
                ("MP4_AUDIO", speech_mp4, "video/mp4", True),
                ("MKV_AUDIO", vlc_videos["MKV"], "video/x-matroska", True),
                ("OPUS", vlc_audios["OPUS"], "audio/ogg", False),
                ("WMA", vlc_audios["WMA"], "audio/x-ms-wma", False),
                ("AIFF", vlc_audios["AIFF"], "audio/x-aiff", False),
                ("AMR", vlc_audios["AMR"], "audio/amr", False),
            ]
            for label, apath, amime, expect_container in audio_cases:
                with apath.open("rb") as fp:
                    r_aud = client.post("/api/analyze/audio", headers=hdr_a, files={"file": (apath.name, fp, amime)})
                assert r_aud.status_code == 200, f"{label}: {r_aud.text}"
                d_aud = r_aud.json()
                created_ids_user_a.append(d_aud["id"])
                assert d_aud["inference_mode"] == "live_model", d_aud
                assert len(d_aud["details"]["waveform_points"]) >= 10
                assert len(d_aud["details"]["segments"]) >= 1
                if expect_container:
                    assert d_aud["details"].get("extracted_from_container") is True, d_aud["details"]
                    assert d_aud["metadata"].get("sample_rate") is not None, d_aud["metadata"]
                    assert any(ind["code"] == "AUDIO_TRACK_EXTRACTED" for ind in d_aud["indicators"])
                print(f"   Audio ({label}): status={d_aud['final_status']}, pred={d_aud['model_prediction']} ({d_aud['confidence_score']}%)")

            with sample_mp4.open("rb") as fp:
                r_silent = client.post(
                    "/api/analyze/audio",
                    headers=hdr_a,
                    files={"file": ("silent_video_only.mp4", fp, "video/mp4")},
                )
            assert r_silent.status_code == 200, r_silent.text
            d_silent = r_silent.json()
            created_ids_user_a.append(d_silent["id"])
            assert d_silent["final_status"] == "UNABLE TO VERIFY", d_silent
            assert d_silent["model_prediction"] == "No Audio Stream Found", d_silent
            assert any(ind["code"] == "AUDIO_NO_STREAM" for ind in d_silent["indicators"]), d_silent["indicators"]
            print(f"   Audio (SILENT_MP4): status={d_silent['final_status']}, pred={d_silent['model_prediction']}")

            print("7. Testing Documents (Unsigned PDF, Valid Signed PDF, Tampered PDF, PNG Scan OCR)...")
            with unsigned_pdf.open("rb") as fp:
                r_u = client.post("/api/verify/document", headers=hdr_a, files={"file": ("unsigned.pdf", fp, "application/pdf")})
            assert r_u.status_code == 200, r_u.text
            d_u = r_u.json()
            created_ids_user_a.append(d_u["id"])
            assert d_u["final_status"] == "UNABLE TO VERIFY", d_u
            assert "Tesseract" in d_u["details"]["ocr_engine"]

            with signed_pdf.open("rb") as fp:
                r_s = client.post("/api/verify/document", headers=hdr_a, files={"file": ("signed.pdf", fp, "application/pdf")})
            assert r_s.status_code == 200, r_s.text
            d_s = r_s.json()
            created_ids_user_a.append(d_s["id"])
            assert d_s["credentials"]["pdf_signature"]["verified"] is True, d_s["credentials"]
            assert d_s["final_status"] == "VERIFIED", d_s

            with tampered_pdf.open("rb") as fp:
                r_t = client.post("/api/verify/document", headers=hdr_a, files={"file": ("tampered.pdf", fp, "application/pdf")})
            assert r_t.status_code == 200, r_t.text
            d_t = r_t.json()
            created_ids_user_a.append(d_t["id"])
            assert d_t["credentials"]["pdf_signature"]["tampered_or_invalid"] is True, d_t["credentials"]
            assert d_t["final_status"] == "SUSPICIOUS", d_t

            with doc_scan_png.open("rb") as fp:
                r_ocr = client.post("/api/verify/document", headers=hdr_a, files={"file": ("doc_scan.png", fp, "image/png")})
            assert r_ocr.status_code == 200, r_ocr.text
            d_ocr = r_ocr.json()
            created_ids_user_a.append(d_ocr["id"])
            assert "VERIFYX" in d_ocr["details"]["ocr_text_excerpt"].upper(), d_ocr["details"]
            print("   Documents & Tesseract OCR all passed!")

            print("8. Testing Security Rejections (Unsupported, Spoofed Magic Bytes, Oversized, Cross-User Access)...")
            r_ext = client.post(
                "/api/analyze/image",
                headers=hdr_a,
                files={"file": ("malware.exe", io.BytesIO(b"MZ123456"), "application/octet-stream")},
            )
            assert r_ext.status_code == 400

            r_spoof = client.post(
                "/api/analyze/image",
                headers=hdr_a,
                files={"file": ("spoofed.jpg", io.BytesIO(b"MZ_NOT_A_JPEG_HEADER_DATA"), "image/jpeg")},
            )
            assert r_spoof.status_code == 400

            r_aud_txt = client.post(
                "/api/analyze/audio",
                headers=hdr_a,
                files={"file": ("notes.txt", io.BytesIO(b"plain text is not audio"), "text/plain")},
            )
            assert r_aud_txt.status_code == 400

            with doc_scan_png.open("rb") as fp:
                r_aud_spoof = client.post(
                    "/api/analyze/audio",
                    headers=hdr_a,
                    files={"file": ("fake_audio.mp4", fp, "video/mp4")},
                )
            assert r_aud_spoof.status_code == 400

            r_vid_spoof_ts = client.post(
                "/api/analyze/video",
                headers=hdr_a,
                files={"file": ("not_really_a_stream.ts", io.BytesIO(b"plain text disguised as ts"), "video/mp2t")},
            )
            assert r_vid_spoof_ts.status_code == 400

            with doc_scan_png.open("rb") as fp:
                r_vid_spoof_mkv = client.post(
                    "/api/analyze/video",
                    headers=hdr_a,
                    files={"file": ("not_mkv.mkv", fp, "video/x-matroska")},
                )
            assert r_vid_spoof_mkv.status_code == 400

            oversized = io.BytesIO(b"\x89PNG\r\n\x1a\n" + (b"0" * (51 * 1024 * 1024)))
            r_big = client.post(
                "/api/analyze/image",
                headers=hdr_a,
                files={"file": ("huge.png", oversized, "image/png")},
            )
            assert r_big.status_code == 413

            # Cross-user access blocked
            assert client.get(f"/api/analysis/{d_s['id']}", headers=hdr_b).status_code == 404
            assert client.get(f"/api/report/{d_s['id']}?format=pdf", headers=hdr_b).status_code == 404
            assert client.delete(f"/api/analysis/{d_s['id']}", headers=hdr_b).status_code == 404

            print("9. Testing Dashboard Statistics, History Search/Filter, & PDF Report Download...")
            r_stats = client.get("/api/dashboard/statistics", headers=hdr_a)
            assert r_stats.status_code == 200
            stats = r_stats.json()
            assert stats["total_analyzed"] == len(created_ids_user_a)
            assert stats["verified_count"] >= 2
            assert stats["suspicious_count"] >= 2

            r_hist = client.get("/api/analysis/history?media_type=document&final_status=VERIFIED", headers=hdr_a)
            assert r_hist.status_code == 200
            assert r_hist.json()["total"] == 1

            r_pdf = client.get(f"/api/report/{d_s['id']}?format=pdf", headers=hdr_a)
            assert r_pdf.status_code == 200
            assert r_pdf.headers["content-type"].startswith("application/pdf")
            assert r_pdf.content.startswith(b"%PDF-")
            assert len(r_pdf.content) > 2000

            print("10. Cleaning up all E2E test records via DELETE /api/analysis/{id}...")
            for cid in created_ids_user_a:
                r_del = client.delete(f"/api/analysis/{cid}", headers=hdr_a)
                assert r_del.status_code == 200
                assert r_del.json()["deleted"] is True

            assert client.get("/api/dashboard/statistics", headers=hdr_a).json()["total_analyzed"] == 0
            print("ALL E2E FORENSIC WORKFLOW & SECURITY TESTS PASSED!")


if __name__ == "__main__":
    run_suite()
