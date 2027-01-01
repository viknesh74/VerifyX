"""Video frame extraction and deepfake timeline analyzer using OpenCV and PyTorch models."""

from __future__ import annotations

import base64
import io
import subprocess
import tempfile
from pathlib import Path
from typing import Any

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image

from app.detectors.image_detector import score_image_arrays
from app.detectors.model_registry import registry
from app.schemas.analysis import IndicatorItem

VIDEO_LIMITATIONS = [
    "Frame sampling inspects representative evenly spaced frames; manipulation occurring strictly between sampled frames may not be detected.",
    "Per-frame scoring does not explicitly model temporal blink/lip-sync motion across consecutive frames.",
    "Heavy video transcoding or low bitrates can mask high-frequency synthesis cues or introduce compression noise.",
]


def _thumb_b64(pil_rgb: Image.Image) -> str:
    thumb = pil_rgb.copy()
    thumb.thumbnail((220, 140))
    buf = io.BytesIO()
    thumb.save(buf, format="JPEG", quality=75)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def _extract_frames_opencv(video_path: Path, max_samples: int = 10) -> tuple[list[tuple[int, float, Image.Image]], dict[str, Any]]:
    cap = cv2.VideoCapture(str(video_path))
    samples: list[tuple[int, float, Image.Image]] = []
    meta: dict[str, Any] = {}
    try:
        if not cap.isOpened():
            return [], meta
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        fps = float(cap.get(cv2.CAP_PROP_FPS) or 25.0)
        if fps <= 0:
            fps = 25.0
        meta = {"total_frames": total_frames, "fps": round(fps, 3)}

        if total_frames > 0:
            count = min(max_samples, total_frames)
            indices = sorted(set(int(x) for x in np.linspace(0, max(total_frames - 1, 0), count)))
            for idx in indices:
                cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
                ok, frame = cap.read()
                if ok and frame is not None:
                    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    samples.append((idx, round(idx / fps, 2), Image.fromarray(rgb)))
        else:
            idx = 0
            while len(samples) < max_samples:
                ok, frame = cap.read()
                if not ok or frame is None:
                    break
                if idx % 15 == 0:
                    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    samples.append((idx, round(idx / fps, 2), Image.fromarray(rgb)))
                idx += 1
    finally:
        cap.release()
    return samples, meta


def _extract_frames_ffmpeg_fallback(video_path: Path, max_samples: int = 8) -> list[tuple[int, float, Image.Image]]:
    """Fallback using bundled ffmpeg binary when OpenCV cannot decode a container codec."""
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    samples: list[tuple[int, float, Image.Image]] = []
    with tempfile.TemporaryDirectory() as tmpdir:
        out_pattern = str(Path(tmpdir) / "frame_%03d.jpg")
        cmd = [
            ffmpeg_exe,
            "-y",
            "-i",
            str(video_path),
            "-vf",
            "fps=1",
            "-frames:v",
            str(max_samples),
            out_pattern,
        ]
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False, timeout=30)
        for i, img_file in enumerate(sorted(Path(tmpdir).glob("frame_*.jpg"))):
            with Image.open(img_file) as im:
                samples.append((i * 25, float(i), im.convert("RGB")))
    return samples


def analyze_video(file_path: Path, video_meta: dict[str, Any]) -> dict[str, Any]:
    """Sample frames across video timeline and score each frame for deepfake manipulation."""
    samples, cap_meta = _extract_frames_opencv(file_path, max_samples=16)
    if not samples:
        samples = _extract_frames_ffmpeg_fallback(file_path, max_samples=12)

    if not samples:
        return {
            "inference_mode": "deterministic_forensics",
            "model_used": "OpenCV / FFmpeg Video Frame Extractor",
            "prediction": "Unreadable Video Stream",
            "confidence_score": None,
            "is_suspicious_ai": False,
            "is_inconclusive": True,
            "inconclusive_reason": (
                "Automated video classification could not run because neither OpenCV nor FFmpeg could extract "
                "decodable visual frames from the uploaded file, and no cryptographic provenance was present."
            ),
            "indicators": [
                IndicatorItem(
                    code="VIDEO_DECODE_FAILED",
                    category="structure",
                    severity="low",
                    title="Unable to Decode Video Frames",
                    detail="Neither OpenCV nor FFmpeg could extract frames from the uploaded stream (it may be audio-only or use an unsupported codec).",
                )
            ],
            "details": {"frames_analyzed": 0, "frames": [], "suspicious_frame_count": 0},
            "limitations": VIDEO_LIMITATIONS,
        }

    vit_loaded = registry.load_image_vit()
    swin_loaded = registry.load_image_swin()
    cnn_loaded = registry.load_face_cnn()

    if not vit_loaded and not swin_loaded and not cnn_loaded:
        return {
            "inference_mode": "demo_mode",
            "model_used": "Unavailable (Model weights could not be loaded)",
            "prediction": "Unavailable (Model Not Loaded)",
            "confidence_score": None,
            "is_suspicious_ai": False,
            "indicators": [
                IndicatorItem(
                    code="MODEL_UNAVAILABLE",
                    category="ai_detection",
                    severity="low",
                    title="Pretrained Video Frame Models Unavailable",
                    detail="Extracted video frames successfully, but pretrained PyTorch model weights could not be loaded.",
                )
            ],
            "details": {
                "frames_analyzed": len(samples),
                "suspicious_frame_count": 0,
                "sampling_note": f"Uniformly sampled {len(samples)} frames",
                "frames": [
                    {
                        "frame_index": idx,
                        "timestamp_sec": ts,
                        "faces_detected": 0,
                        "vit_score": 0.0,
                        "face_score": None,
                        "combined_score": 0.0,
                        "is_suspicious": False,
                        "thumbnail_b64": _thumb_b64(img),
                    }
                    for idx, ts, img in samples
                ],
            },
            "limitations": VIDEO_LIMITATIONS,
        }

    frame_results: list[dict[str, Any]] = []
    min_short_edge = min(min(img.size) for _, _, img in samples)
    for idx, ts, img in samples:
        res = score_image_arrays(img, run_tiles=False)
        vit_s = res["vit_fake_prob"] if res["vit_fake_prob"] is not None else 0.0
        swin_s = res["swin_fake_prob"] if res["swin_fake_prob"] is not None else 0.0
        face_s = res["face_fake_prob"]
        # Weighted ensemble across available scene models, preserving strong face-swap detections
        if res["vit_loaded"] and res["swin_loaded"]:
            ai_frame = 0.60 * vit_s + 0.40 * swin_s
            if vit_s >= 0.55 and swin_s >= 0.55:
                ai_frame = max(ai_frame, max(vit_s, swin_s))
        elif res["vit_loaded"]:
            ai_frame = vit_s
        else:
            ai_frame = swin_s
        combined = max(ai_frame, face_s) if face_s is not None else ai_frame
        is_susp = combined >= 0.58
        frame_results.append(
            {
                "frame_index": idx,
                "timestamp_sec": ts,
                "faces_detected": res["faces_detected"],
                "vit_score": round(vit_s, 4),
                "swin_score": round(swin_s, 4),
                "face_score": round(face_s, 4) if face_s is not None else None,
                "combined_score": round(combined, 4),
                "is_suspicious": is_susp,
                "thumbnail_b64": _thumb_b64(img),
            }
        )

    suspicious_frames = [f for f in frame_results if f["is_suspicious"]]
    max_score = max(f["combined_score"] for f in frame_results)
    mean_score = float(np.mean([f["combined_score"] for f in frame_results]))
    p90_score = float(np.percentile([f["combined_score"] for f in frame_results], 90))
    total_faces = sum(f["faces_detected"] for f in frame_results)
    low_res_video = min_short_edge < 320

    models_active = []
    if vit_loaded:
        models_active.append(registry.image_vit["model_id"])
    if swin_loaded:
        models_active.append(registry.image_swin["model_id"])
    if cnn_loaded:
        models_active.append(registry.face_cnn["model_id"])

    # Require sustained multi-frame evidence or a high-confidence peak to reduce single-frame compression false positives
    is_suspicious_ai = (
        len(suspicious_frames) >= 2
        or (len(suspicious_frames) == 1 and max_score >= 0.80)
        or p90_score >= 0.65
    )
    is_inconclusive = (not is_suspicious_ai) and (
        low_res_video or (not vit_loaded or not swin_loaded) or (0.42 <= max_score < 0.58)
    )
    indicators: list[IndicatorItem] = []

    if is_suspicious_ai:
        ts_list = ", ".join(f"{f['timestamp_sec']}s" for f in suspicious_frames[:6])
        indicators.append(
            IndicatorItem(
                code="VIDEO_FRAME_MANIPULATION",
                category="manipulation",
                severity="high" if len(suspicious_frames) >= 3 or max_score >= 0.8 else "medium",
                title="Deepfake Indicators Across Sampled Video Frames",
                detail=(
                    f"{len(suspicious_frames)} of {len(frame_results)} sampled frames exceeded synthetic threshold "
                    f"(peak {max_score * 100:.1f}%, p90 {p90_score * 100:.1f}% at timestamps: {ts_list or 'peak frame'})."
                ),
            )
        )
        prediction = "Suspicious Deepfake Frame Indicators"
        confidence = round(min(98.5, max(65.0, max(max_score, p90_score) * 98.5)), 2)
    elif is_inconclusive:
        reason_bits = []
        if low_res_video:
            reason_bits.append(f"low frame resolution (short edge {min_short_edge}px < 320px)")
        if not vit_loaded or not swin_loaded:
            reason_bits.append("partial scene detector coverage")
        if 0.42 <= max_score < 0.58:
            reason_bits.append(f"borderline peak frame score ({max_score * 100:.1f}%)")
        reason_txt = "; ".join(reason_bits) or "ambiguous frame signals"
        indicators.append(
            IndicatorItem(
                code="VIDEO_INCONCLUSIVE",
                category="ai_detection",
                severity="low",
                title="Video Classification Marked INCONCLUSIVE",
                detail=f"Cannot reliably classify video frames: {reason_txt}.",
            )
        )
        prediction = "INCONCLUSIVE — Borderline or Degraded Video Frames"
        confidence = None
    else:
        indicators.append(
            IndicatorItem(
                code="VIDEO_FRAMES_CLEAN",
                category="ai_detection",
                severity="info",
                title="Sampled Frame Inspection Within Normal Range",
                detail=(
                    f"Analyzed {len(frame_results)} uniformly sampled frames ({total_faces} face detections); "
                    f"mean manipulation score {mean_score * 100:.1f}% (p90 {p90_score * 100:.1f}%)."
                ),
            )
        )
        prediction = "No Frame Deepfake Indicators Flagged"
        confidence = round(min(95.0, max(70.0, (1.0 - p90_score) * 95.0)), 2)

    duration_s = video_meta.get("duration_seconds")
    sampling_note = (
        f"Uniformly sampled {len(frame_results)} frames across "
        + (f"{duration_s}s duration" if duration_s else f"{cap_meta.get('total_frames', len(frame_results))} frames")
    )

    return {
        "inference_mode": "live_model",
        "model_used": " + ".join(models_active),
        "prediction": prediction,
        "confidence_score": confidence,
        "is_suspicious_ai": is_suspicious_ai,
        "is_inconclusive": is_inconclusive,
        **(
            {
                "inconclusive_reason": (
                    f"Automated video classification was INCONCLUSIVE due to borderline scores, "
                    f"low frame resolution ({min_short_edge}px short edge), or partial detector coverage."
                )
            }
            if is_inconclusive
            else {}
        ),
        "indicators": indicators,
        "details": {
            "frames_analyzed": len(frame_results),
            "suspicious_frame_count": len(suspicious_frames),
            "suspicious_timestamps": [f["timestamp_sec"] for f in suspicious_frames],
            "max_frame_score": round(max_score, 4),
            "mean_frame_score": round(mean_score, 4),
            "p90_frame_score": round(p90_score, 4),
            "total_faces_detected": total_faces,
            "sampling_note": sampling_note,
            "frames": frame_results,
        },
        "limitations": VIDEO_LIMITATIONS,
    }
