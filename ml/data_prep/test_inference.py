#!/usr/bin/env python3
"""
Test script for YOLO + EasyOCR inference pipeline.

Runs inference on 5 validation images from the processed dataset and prints
the detected plate text and confidence. Saves annotated images to
ml/processed/inference_check/.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

# Add backend to path
BACKEND_DIR = Path(__file__).resolve().parents[2] / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from app.inference import PlateDetector, get_detector


def main() -> int:
    print("=" * 60)
    print("YOLO + EasyOCR Inference Test")
    print("=" * 60)

    # Check detector
    detector = get_detector()
    print(f"\nDetector initialized:")
    print(f"  Model: {detector.model}")
    print(f"  OCR available: {detector.ocr_available}")
    if not detector.ocr_available:
        print(f"  OCR error: {getattr(detector, '_ocr_error', 'unknown')}")
        return 1

    # Test images — 5 validation images
    test_images = [
        "ml/processed/yolo/images/val/CG12.jpg",
        "ml/processed/yolo/images/val/video11_1010.jpg",
        "ml/processed/yolo/images/val/video6_920.jpg",
        "ml/processed/yolo/images/val/GJ27.jpg",
        "ml/processed/yolo/images/val/AP26.jpg",
    ]

    # Output directory for annotated images
    out_dir = Path("ml/processed/inference_check")
    out_dir.mkdir(parents=True, exist_ok=True)
    print(f"\nAnnotated images will be saved to: {out_dir}")

    print("\n" + "=" * 60)
    print("Running inference on 5 test images...")
    print("=" * 60)

    results = []

    for img_path_str in test_images:
        img_path = Path(img_path_str)
        if not img_path.exists():
            print(f"  SKIP: {img_path.name} — file not found")
            continue

        print(f"\n--- {img_path.name} ---")
        img_bytes = img_path.read_bytes()

        # Run detection with annotation
        result = detector.detect_and_annotate(
            img_bytes,
            camera_id="TEST-CAM",
            timestamp="2026-09-07T12:00:00Z",
            output_path=out_dir / img_path.name,
        )

        print(f"  Plate number: {result['plateNumber'] or '(none detected)'}")
        print(f"  Plate confidence: {result['plateConfidence']:.1f}%")
        print(f"  Vehicle bbox: x={result['bbox']['x']:.0f}, y={result['bbox']['y']:.0f}, w={result['bbox']['width']:.0f}, h={result['bbox']['height']:.0f}")
        if result.get('plateBbox'):
            pb = result['plateBbox']
            print(f"  Plate bbox:   x={pb['x']:.0f}, y={pb['y']:.0f}, w={pb['width']:.0f}, h={pb['height']:.0f}")
        else:
            print(f"  Plate bbox:   (none)")

        results.append({
            "image": img_path.name,
            "plate_number": result["plateNumber"],
            "plate_confidence": result["plateConfidence"],
            "bbox": result["bbox"],
            "plate_bbox": result.get("plateBbox"),
        })

    # Summary
    print("\n" + "=" * 60)
    print("SUMMARY")
    print("=" * 60)
    detected = sum(1 for r in results if r["plate_number"])
    print(f"  Images tested: {len(results)}")
    print(f"  Plates detected: {detected}")
    print(f"  Detection rate: {detected/len(results)*100:.0f}%")

    print("\n" + "=" * 60)
    print("EXAMPLE JSON EVENT (first detection)")
    print("=" * 60)
    if results and results[0]["plate_number"]:
        example = {
            "cameraId": "TEST-CAM",
            "timestamp": "2026-09-07T12:00:00Z",
            "plateNumber": results[0]["plate_number"],
            "plateConfidence": results[0]["plate_confidence"],
            "vehicleType": "Car",
            "vehicleConfidence": 50.0,
            "bbox": results[0]["bbox"],
            "plateBbox": results[0]["plate_bbox"],
        }
        print(json.dumps(example, indent=2))

    print("\n" + "=" * 60)
    print("ALL RESULTS")
    print("=" * 60)
    for r in results:
        status = "✓" if r["plate_number"] else "✗"
        print(f"  {status} {r['image']}: {r['plate_number'] or 'NO PLATE'} ({r['plate_confidence']:.1f}%)")

    return 0


if __name__ == "__main__":
    sys.exit(main())
