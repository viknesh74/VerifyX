"""Production validation test for analyze_image() across genuine photos, AI images, degraded JPEGs, and mallu.jpeg."""

from __future__ import annotations

import io
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ["HF_HOME"] = str(Path(r"c:\Users\ADMIN\Downloads\dubai\models\hf_cache"))
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"
os.environ["VERIFYX_OFFLINE_MODELS"] = "true"

from PIL import Image

from app.detectors.image_detector import analyze_image


def main() -> None:
    out_dir = Path(__file__).resolve().parent / "eval_samples"
    real_files = sorted((out_dir / "real").glob("*"))[:30]
    ai_files = sorted((out_dir / "ai").glob("*"))[:40]
    # Filter AI images >= 360px for standard-resolution recall metrics, and keep <360px separately
    ai_std = [p for p in ai_files if min(Image.open(p).size) >= 360]
    ai_low = [p for p in ai_files if min(Image.open(p).size) < 360]

    mallu_path = Path(
        r"C:\Users\ADMIN\Downloads\dubai\backend\uploads\e44b9843-d17b-42a0-bd8f-83259ae6fdf6\bd14e7db3b2f46a1920854b0d9003451.jpeg"
    )

    print("=== 1. Testing mallu.jpeg through production analyze_image() ===", flush=True)
    m_res = analyze_image(mallu_path)
    m_det = m_res["details"]
    print(
        f"  File: mallu.jpeg ({m_det['image_dimensions'][0]}x{m_det['image_dimensions'][1]})\n"
        f"  Models: {m_res['model_used']}\n"
        f"  Detection Status: {m_det['detection_status']}\n"
        f"  Prediction: {m_res['prediction']}\n"
        f"  Calibrated Confidence: {m_res['confidence_score']}\n"
        f"  ViT (Full/Tiles): {m_det['vit_full_prob']} / {m_det['vit_fake_prob']} | tiles={m_det['vit_tile_scores']}\n"
        f"  Swin (Full/Tiles): {m_det['swin_full_prob']} / {m_det['swin_fake_prob']} | tiles={m_det['swin_tile_scores']}\n"
        f"  Face CNN: {m_det['face_fake_prob']} (faces={m_det['faces_detected']}, small_skipped={m_det['small_faces_skipped']})\n"
        f"  Rationale: {m_det['decision_rationale']}",
        flush=True,
    )
    assert m_det["detection_status"] == "INCONCLUSIVE", m_res
    assert m_res["confidence_score"] is None

    print("\n=== 2. Testing Pristine Genuine Photographs (n=30) ===", flush=True)
    real_counts = {"AI GENERATED": 0, "DEEPFAKE DETECTED": 0, "INCONCLUSIVE": 0, "AUTHENTIC LIKELY": 0, "ANALYSIS FAILED": 0}
    for p in real_files:
        res = analyze_image(p)
        st = res["details"]["detection_status"]
        real_counts[st] += 1
        assert res["confidence_score"] is None or res["confidence_score"] < 100.0, "Never report uncalibrated 100%"
        if st != "AUTHENTIC LIKELY":
            print(f"  [Real] {p.name:16s} -> {st} ({res['confidence_score']}) | vit={res['details']['vit_fake_prob']} swin_f={res['details']['swin_full_prob']} swin_m={res['details']['swin_fake_prob']}")
    print("  Pristine Genuine Summary:", real_counts, flush=True)
    assert real_counts["AI GENERATED"] == 0, f"Expected 0 false-positive AI detections on real photos, got {real_counts}"
    assert real_counts["AUTHENTIC LIKELY"] >= 20, real_counts

    print("\n=== 3. Testing Standard-Resolution AI-Generated Images (>=360px, n={}) ===".format(len(ai_std)), flush=True)
    ai_std_counts = {"AI GENERATED": 0, "DEEPFAKE DETECTED": 0, "INCONCLUSIVE": 0, "AUTHENTIC LIKELY": 0, "ANALYSIS FAILED": 0}
    for p in ai_std:
        res = analyze_image(p)
        st = res["details"]["detection_status"]
        ai_std_counts[st] += 1
        if st != "AI GENERATED":
            print(f"  [AI std] {p.name:16s} -> {st} ({res['confidence_score']}) | vit={res['details']['vit_fake_prob']} swin_f={res['details']['swin_full_prob']}")
    print("  AI Standard-Res Summary:", ai_std_counts, flush=True)
    assert (ai_std_counts["AI GENERATED"] + ai_std_counts["DEEPFAKE DETECTED"]) >= int(0.75 * len(ai_std)), ai_std_counts

    print("\n=== 4. Testing Low-Res AI-Generated Images (<360px, n={}) ===".format(len(ai_low)), flush=True)
    ai_low_counts = {"AI GENERATED": 0, "DEEPFAKE DETECTED": 0, "INCONCLUSIVE": 0, "AUTHENTIC LIKELY": 0, "ANALYSIS FAILED": 0}
    for p in ai_low:
        res = analyze_image(p)
        st = res["details"]["detection_status"]
        ai_low_counts[st] += 1
    print("  AI Low-Res Summary:", ai_low_counts, flush=True)

    print("\n=== 5. Testing 288x512 JPEG-Compressed Real Stress Set (n=15) ===", flush=True)
    deg_counts = {"AI GENERATED": 0, "DEEPFAKE DETECTED": 0, "INCONCLUSIVE": 0, "AUTHENTIC LIKELY": 0, "ANALYSIS FAILED": 0}
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        for p in real_files[:15]:
            im = Image.open(p).convert("RGB")
            w, h = im.size
            cw = min(w, int(h * 9 / 16))
            imd = im.crop(((w - cw) // 2, 0, (w + cw) // 2, h)).resize((288, 512), Image.Resampling.BICUBIC)
            tp = Path(td) / f"deg_{p.name}.jpg"
            imd.save(tp, format="JPEG", quality=75)
            res = analyze_image(tp)
            deg_counts[res["details"]["detection_status"]] += 1

        # 6. Manipulated Face Verification (EfficientNet-B4) vs Real Face
        real_face_p = out_dir / "real" / "cf_10000_6.jpg"
        fake_face_p = out_dir / "ai" / "hemg_0_3.jpg"
        if real_face_p.exists() and fake_face_p.exists():
            rf = analyze_image(real_face_p)
            ff = analyze_image(fake_face_p)
            print(f"\n=== 6. Face Verification: RealFace={rf['details']['detection_status']} (face={rf['details']['face_fake_prob']}) | FakeFace={ff['details']['detection_status']} (face={ff['details']['face_fake_prob']}) ===")
            assert rf["details"]["detection_status"] == "AUTHENTIC LIKELY", rf
            assert ff["details"]["detection_status"] == "DEEPFAKE DETECTED", ff

        # 7. Corrupt JPEG / Partial & Total Model Failure Guards -> Never AUTHENTIC LIKELY
        corrupt_jpg = Path(td) / "corrupt.jpg"
        corrupt_jpg.write_bytes(b"\xff\xd8\xff\xe0\x00\x10JFIF_CORRUPTED_PIXEL_DATA")
        c_res = analyze_image(corrupt_jpg)
        assert c_res["details"]["detection_status"] == "ANALYSIS FAILED", c_res
        assert c_res["confidence_score"] is None

        from app.detectors.image_detector import _evaluate_image_signals
        partial_fail = _evaluate_image_signals(
            width=800,
            height=800,
            scores={
                "vit_loaded": False,
                "swin_loaded": True,
                "cnn_loaded": True,
                "vit_full_prob": None,
                "vit_fake_prob": None,
                "swin_full_prob": 0.01,
                "swin_fake_prob": 0.01,
                "face_fake_prob": None,
                "faces_detected": 0,
            },
        )
        assert partial_fail["detection_status"] == "INCONCLUSIVE", partial_fail
        total_fail = _evaluate_image_signals(
            width=800,
            height=800,
            scores={
                "vit_loaded": False,
                "swin_loaded": False,
                "cnn_loaded": False,
                "vit_full_prob": None,
                "vit_fake_prob": None,
                "swin_full_prob": None,
                "swin_fake_prob": None,
                "face_fake_prob": None,
                "faces_detected": 0,
            },
        )
        assert total_fail["detection_status"] == "ANALYSIS FAILED", total_fail
    print("  288x512_Q75 Real Summary:", deg_counts, flush=True)
    assert deg_counts["AI GENERATED"] == 0, deg_counts

    print("\nALL IMAGE DETECTOR DATASET VALIDATION ASSERTIONS PASSED!", flush=True)


if __name__ == "__main__":
    main()
