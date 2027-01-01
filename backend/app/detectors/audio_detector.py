"""Audio synthetic speech / deepfake detector using Librosa and pretrained Wav2Vec2."""

from __future__ import annotations

import subprocess
import uuid
from pathlib import Path
from typing import Any

import imageio_ffmpeg
import librosa
import numpy as np
import soundfile as sf
import torch

from app.config import TEMP_DIR, VIDEO_CONTAINER_EXTENSIONS
from app.detectors.model_registry import registry
from app.schemas.analysis import IndicatorItem
from app.utils.file_security import cleanup_file

AUDIO_LIMITATIONS = [
    "MelodyMachine/Deepfake-audio-detection-V2 is a Wav2Vec2 sequence classifier trained on specific English/benchmark spoofing corpora; unseen TTS/VC engines, noisy backgrounds, or non-English speech may degrade accuracy.",
    "For VLC-compatible video and audio containers (MP4/MKV/AVI/MOV/FLV/WMV/TS/MPG/3GP/M4A/AAC/OGG/OPUS/WMA/WEBM/AMR), VerifyX demuxes only the audio track via FFmpeg into 16 kHz mono PCM; visual frames are not inspected by Audio Detection.",
    "Heavy lossy audio compression (low-bitrate MP3/AAC/WMA/WhatsApp re-encoding) can alter high-frequency vocoder artifacts.",
    "Acoustic telemetry (spectral centroid, flatness, ZCR) characterizes signal physics and is not standalone proof of synthetic speech.",
]


class NoAudioStreamError(ValueError):
    """Raised when an uploaded media container has no decodable audio stream."""


def _load_audio_16k_mono(file_path: Path) -> tuple[np.ndarray, int]:
    """Load audio and resample to 16 kHz mono float32; extract/convert via ffmpeg for compressed or MP4 containers."""
    try:
        data, sr = sf.read(str(file_path), dtype="float32", always_2d=False)
        if data.ndim > 1:
            data = np.mean(data, axis=1)
        if sr != 16000:
            data = librosa.resample(data, orig_sr=sr, target_sr=16000)
        return data.astype(np.float32), sr
    except Exception:
        temp_wav = TEMP_DIR / f"{uuid.uuid4().hex}.wav"
        try:
            ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
            proc = subprocess.run(
                [ffmpeg_exe, "-y", "-i", str(file_path), "-vn", "-ac", "1", "-ar", "16000", str(temp_wav)],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                timeout=45,
            )
            if proc.returncode != 0:
                stderr = proc.stderr or ""
                lowered = stderr.lower()
                if (
                    "does not contain any stream" in lowered
                    or "matches no streams" in lowered
                    or ("stream #" in lowered and "audio:" not in lowered)
                ):
                    raise NoAudioStreamError(
                        "Uploaded container has no decodable audio stream (video-only or silent trackless container)."
                    )
                last_line = stderr.strip().splitlines()[-1] if stderr.strip() else "unknown FFmpeg error"
                raise RuntimeError(f"FFmpeg audio decode error: {last_line}")
            data, sr = sf.read(str(temp_wav), dtype="float32", always_2d=False)
            if data.ndim > 1:
                data = np.mean(data, axis=1)
            return data.astype(np.float32), sr
        finally:
            cleanup_file(temp_wav)


def _extract_waveform_and_features(audio: np.ndarray, sr: int = 16000) -> dict[str, Any]:
    duration = float(len(audio) / sr)
    # Build 90-point normalized RMS envelope for interactive waveform visualization
    points_count = min(90, max(12, len(audio) // 400))
    chunks = np.array_split(np.abs(audio), points_count)
    peak = float(np.max(np.abs(audio)) or 1.0)
    waveform_points = [
        {
            "time_sec": round((i / points_count) * duration, 2),
            "amplitude": round(float(np.mean(c) / peak), 4),
        }
        for i, c in enumerate(chunks)
    ]

    rms = float(np.mean(librosa.feature.rms(y=audio)))
    zcr = float(np.mean(librosa.feature.zero_crossing_rate(y=audio)))
    centroid = float(np.mean(librosa.feature.spectral_centroid(y=audio, sr=sr)))
    flatness = float(np.mean(librosa.feature.spectral_flatness(y=audio)))
    mfcc = librosa.feature.mfcc(y=audio, sr=sr, n_mfcc=5)
    mfcc_means = [round(float(x), 3) for x in np.mean(mfcc, axis=1)]

    return {
        "duration_seconds": round(duration, 3),
        "sample_rate": sr,
        "waveform_points": waveform_points,
        "acoustic_features": {
            "rms_energy": round(rms, 5),
            "zero_crossing_rate": round(zcr, 5),
            "spectral_centroid_hz": round(centroid, 1),
            "spectral_flatness": round(flatness, 5),
            "mfcc_means": mfcc_means,
        },
    }


def analyze_audio(file_path: Path, audio_meta: dict[str, Any]) -> dict[str, Any]:
    """Run Librosa feature extraction and Wav2Vec2 synthetic speech detection across windows."""
    ext = file_path.suffix.lower()
    extracted_from_container = ext in VIDEO_CONTAINER_EXTENSIONS or bool(audio_meta.get("has_video_stream"))
    try:
        audio_16k, orig_sr = _load_audio_16k_mono(file_path)
    except NoAudioStreamError as exc:
        return {
            "inference_mode": "deterministic_forensics",
            "model_used": "FFmpeg Audio Demuxer",
            "prediction": "No Audio Stream Found",
            "confidence_score": None,
            "is_suspicious_ai": False,
            "is_inconclusive": True,
            "inconclusive_reason": (
                "Automated audio classification could not run because the uploaded container does not contain "
                "a decodable audio stream (and no cryptographic provenance was verified)."
            ),
            "indicators": [
                IndicatorItem(
                    code="AUDIO_NO_STREAM",
                    category="structure",
                    severity="low",
                    title="No Audio Stream Found in Container",
                    detail=f"{exc} Use Video Detection if you want to inspect visual frames instead.",
                )
            ],
            "details": {
                "duration_seconds": audio_meta.get("duration_seconds"),
                "extracted_from_container": extracted_from_container,
                "source_container": ext.lstrip(".").upper(),
                "segments": [],
            },
            "limitations": AUDIO_LIMITATIONS,
        }
    except Exception as exc:
        return {
            "inference_mode": "deterministic_forensics",
            "model_used": "Librosa Acoustic Decoder",
            "prediction": "Unreadable Audio Stream",
            "confidence_score": None,
            "is_suspicious_ai": False,
            "is_inconclusive": True,
            "inconclusive_reason": (
                "Automated audio classification could not run because the audio stream failed to decode cleanly, "
                "and no cryptographic provenance was present."
            ),
            "indicators": [
                IndicatorItem(
                    code="AUDIO_DECODE_FAILED",
                    category="structure",
                    severity="low",
                    title="Audio Decoding Error",
                    detail=f"Failed to decode audio samples cleanly: {exc}",
                )
            ],
            "details": {
                "duration_seconds": audio_meta.get("duration_seconds"),
                "extracted_from_container": extracted_from_container,
                "source_container": ext.lstrip(".").upper(),
                "segments": [],
            },
            "limitations": AUDIO_LIMITATIONS,
        }

    if len(audio_16k) < 1600:
        return {
            "inference_mode": "deterministic_forensics",
            "model_used": "Librosa Acoustic Analyzer",
            "prediction": "Audio Too Short (< 0.1s)",
            "confidence_score": None,
            "is_suspicious_ai": False,
            "is_inconclusive": True,
            "inconclusive_reason": (
                "Automated audio classification was INCONCLUSIVE because the audio clip is shorter than 0.1 seconds, "
                "and no cryptographic provenance was present."
            ),
            "indicators": [
                IndicatorItem(
                    code="AUDIO_TOO_SHORT",
                    category="structure",
                    severity="low",
                    title="Insufficient Audio Length",
                    detail="Audio clip is shorter than 0.1 seconds and cannot be reliably evaluated by Wav2Vec2.",
                )
            ],
            "details": {
                "duration_seconds": round(len(audio_16k) / 16000.0, 3),
                "extracted_from_container": extracted_from_container,
                "source_container": ext.lstrip(".").upper(),
                "segments": [],
            },
            "limitations": AUDIO_LIMITATIONS,
        }

    features = _extract_waveform_and_features(audio_16k, sr=16000)
    features["original_sample_rate"] = audio_meta.get("sample_rate") or orig_sr
    features["extracted_from_container"] = extracted_from_container
    features["source_container"] = ext.lstrip(".").upper()

    if not registry.load_audio_wav2vec():
        return {
            "inference_mode": "demo_mode",
            "model_used": "Unavailable (Wav2Vec2 weights could not be loaded)",
            "prediction": "Unavailable (Model Not Loaded)",
            "confidence_score": None,
            "is_suspicious_ai": False,
            "indicators": [
                IndicatorItem(
                    code="MODEL_UNAVAILABLE",
                    category="ai_detection",
                    severity="low",
                    title="Pretrained Wav2Vec2 Speech Model Unavailable",
                    detail="Extracted waveform and Librosa spectral metrics, but Wav2Vec2 weights could not be loaded.",
                )
            ],
            "details": {**features, "segments": []},
            "limitations": AUDIO_LIMITATIONS,
        }

    processor = registry.audio_wav2vec["processor"]
    model = registry.audio_wav2vec["model"]
    fake_idx = registry.audio_wav2vec["fake_index"]

    # Peak-normalize quietly recorded audio so Wav2Vec2 receives consistent signal gain
    peak_amp = float(np.max(np.abs(audio_16k)) or 0.0)
    if peak_amp < 0.002:
        return {
            "inference_mode": "deterministic_forensics",
            "model_used": "Librosa Energy Gate",
            "prediction": "Near-Silent Audio Stream",
            "confidence_score": None,
            "is_suspicious_ai": False,
            "is_inconclusive": True,
            "inconclusive_reason": (
                "Automated audio classification was INCONCLUSIVE because the audio track is near-silent "
                "(insufficient vocal energy for Wav2Vec2 deepfake analysis)."
            ),
            "indicators": [
                IndicatorItem(
                    code="AUDIO_SILENT",
                    category="structure",
                    severity="low",
                    title="Near-Silent Audio Track Detected",
                    detail="Audio peak amplitude is below speech detection threshold; synthetic speech inference skipped.",
                )
            ],
            "details": {**features, "segments": []},
            "limitations": AUDIO_LIMITATIONS,
        }
    audio_norm = (audio_16k / peak_amp * 0.95).astype(np.float32)

    # Analyze sliding 6-second windows (hop 2.5s, capped at 12 active windows) with RMS silence gating
    win_samples = 6 * 16000
    hop_samples = int(2.5 * 16000)
    windows: list[tuple[float, float, np.ndarray]] = []
    if len(audio_norm) <= win_samples:
        windows.append((0.0, round(len(audio_norm) / 16000.0, 2), audio_norm))
    else:
        pos = 0
        while pos < len(audio_norm) and len(windows) < 12:
            end = min(len(audio_norm), pos + win_samples)
            seg = audio_norm[pos:end]
            seg_rms = float(np.sqrt(np.mean(seg ** 2)))
            if len(seg) >= 8000 and seg_rms >= 0.015:
                windows.append((round(pos / 16000.0, 2), round(end / 16000.0, 2), seg))
            if end == len(audio_norm):
                break
            pos += hop_samples
    if not windows:
        windows.append((0.0, round(min(len(audio_norm), win_samples) / 16000.0, 2), audio_norm[:win_samples]))

    segments: list[dict[str, Any]] = []
    for start_s, end_s, seg in windows:
        inputs = processor(seg, sampling_rate=16000, return_tensors="pt", padding=True)
        with torch.no_grad():
            logits = model(**inputs).logits
            probs = torch.softmax(logits, dim=-1)[0].tolist()
            fake_prob = float(probs[fake_idx])
            real_prob = float(1.0 - fake_prob)
        segments.append(
            {
                "start_sec": start_s,
                "end_sec": end_s,
                "fake_prob": round(fake_prob, 4),
                "real_prob": round(real_prob, 4),
            }
        )

    max_fake = max(s["fake_prob"] for s in segments)
    mean_fake = float(np.mean([s["fake_prob"] for s in segments]))
    p90_fake = float(np.percentile([s["fake_prob"] for s in segments], 90))
    is_suspicious_ai = max_fake >= 0.62 or mean_fake >= 0.55 or p90_fake >= 0.60
    is_inconclusive = (not is_suspicious_ai) and (0.42 <= max_fake < 0.62)

    indicators: list[IndicatorItem] = []
    if extracted_from_container:
        indicators.append(
            IndicatorItem(
                code="AUDIO_TRACK_EXTRACTED",
                category="metadata",
                severity="info",
                title="Audio Track Extracted From Media Container",
                detail=(
                    f"Demuxed audio stream from {ext} container into 16 kHz mono PCM for Librosa & Wav2Vec2 analysis. "
                    "Visual frames (if present) are not analyzed here; use Video Detection for visual deepfake checks."
                ),
            )
        )
    if is_suspicious_ai:
        susp_windows = [f"{s['start_sec']}-{s['end_sec']}s" for s in segments if s["fake_prob"] >= 0.55]
        indicators.append(
            IndicatorItem(
                code="WAV2VEC2_SYNTHETIC_SPEECH",
                category="ai_detection",
                severity="high" if max_fake >= 0.80 else "medium",
                title="Synthetic / Deepfake Speech Indicators Detected",
                detail=(
                    f"Wav2Vec2 classifier flagged synthetic speech patterns (peak {max_fake * 100:.1f}%, "
                    f"mean {mean_fake * 100:.1f}%, p90 {p90_fake * 100:.1f}% across active windows: {', '.join(susp_windows) or 'full clip'})."
                ),
            )
        )
        prediction = "Synthetic / AI Speech Indicators"
        confidence = round(min(98.5, max(65.0, max(max_fake, p90_fake) * 98.5)), 2)
    elif is_inconclusive:
        indicators.append(
            IndicatorItem(
                code="WAV2VEC2_BORDERLINE",
                category="ai_detection",
                severity="low",
                title="Borderline Synthetic Speech Signal (INCONCLUSIVE)",
                detail=(
                    f"Wav2Vec2 returned an ambiguous peak synthetic score ({max_fake * 100:.1f}%, mean {mean_fake * 100:.1f}%). "
                    "Background noise, compression, or mixed speech may require manual acoustic review."
                ),
            )
        )
        prediction = "INCONCLUSIVE — Borderline Speech Score"
        confidence = None
    else:
        indicators.append(
            IndicatorItem(
                code="WAV2VEC2_NATURAL_SPEECH",
                category="ai_detection",
                severity="info",
                title="Synthetic Speech Classifier Within Natural Range",
                detail=(
                    f"Wav2Vec2 scored mean authenticity {(1 - mean_fake) * 100:.1f}% "
                    f"(peak synthetic probability: {max_fake * 100:.1f}% across {len(segments)} active window(s))."
                ),
            )
        )
        prediction = "No Synthetic Speech Flagged"
        confidence = round(min(95.0, max(70.0, (1.0 - p90_fake) * 95.0)), 2)

    return {
        "inference_mode": "live_model",
        "model_used": registry.audio_wav2vec["model_id"],
        "prediction": prediction,
        "confidence_score": confidence,
        "is_suspicious_ai": is_suspicious_ai,
        "is_inconclusive": is_inconclusive,
        **(
            {
                "inconclusive_reason": (
                    f"Wav2Vec2 returned a borderline synthetic probability ({max_fake * 100:.1f}%); "
                    "manual forensic listening review is recommended."
                )
            }
            if is_inconclusive
            else {}
        ),
        "indicators": indicators,
        "details": {
            **features,
            "max_fake_prob": round(max_fake, 4),
            "mean_fake_prob": round(mean_fake, 4),
            "p90_fake_prob": round(p90_fake, 4),
            "active_windows": len(segments),
            "segments": segments,
        },
        "limitations": AUDIO_LIMITATIONS,
    }
