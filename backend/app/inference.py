"""
SIH26127 ANPR inference pipeline — YOLO plate detection + EasyOCR.

Single source for the live pipeline behind POST /api/v1/detect/frame.
"""

from __future__ import annotations

import base64
import io
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import cv2
import numpy as np
from PIL import Image, ImageDraw

from ultralytics import YOLO


class PlateDetector:
    """YOLO → crop → EasyOCR → structured event.

    Designed to be instantiated once at backend startup and reused per frame.
    """

    def __init__(
        self,
        model_path: str,
        *,
        ocr_lang: list[str] = ["en"],
        ocr_low_conf: float = 0.30,
    ) -> None:
        self.model = YOLO(model_path)
        try:
            import easyocr

            self.reader = easyocr.Reader(
                lang_list=ocr_lang,
                gpu=True if self._has_mps_or_cuda() else False,
                verbose=False,
            )
            self.ocr_available = True
        except Exception as exc:
            self.reader = None
            self.ocr_available = False
            self._ocr_error = str(exc)

        self.low_conf_threshold = ocr_low_conf

    @staticmethod
    def _has_mps_or_cuda() -> bool:
        try:
            import torch

            return (
                hasattr(torch.backends, "mps")
                and torch.backends.mps.is_available()
                or torch.cuda.is_available()
            )
        except Exception:
            return False

    def detect(
        self,
        image_bytes: bytes,
        *,
        camera_id: str = "CAM-001",
        timestamp: Optional[str] = None,
        vehicle_type: str = "Car",
        vehicle_confidence: float = 50.0,
    ) -> dict:
        """Run full pipeline on a single frame.

        Returns a dict matching the RawDetectionEvent wire format. If no plate
        is detected, returns a dict with plateNumber="" and plateConfidence=0.
        """
        if timestamp is None:
            timestamp = datetime.now(timezone.utc).isoformat()

        img = self._bytes_to_pil(image_bytes)
        if img is None:
            return self._empty_event(camera_id, timestamp)

        # YOLO inference on CPU/MPS — ultralytics handles device internally
        results = self.model(img, verbose=False)
        plates = self._extract_plate_candidates(results, img.size)

        if not plates:
            return self._empty_event(camera_id, timestamp)

        # Sort by confidence, take best
        plates.sort(key=lambda p: p["confidence"], reverse=True)
        best = plates[0]

        # Crop the plate region
        crop = self._crop_plate(img, best["xyxy"])

        # EasyOCR on the crop
        ocr_result = self._run_ocr(crop) if self.ocr_available else None

        plate_number = ocr_result["text"] if ocr_result else ""
        ocr_conf = ocr_result["confidence"] if ocr_result else 0.0
        # Scale OCR confidence to 0-100 range (EasyOCR returns 0-1)
        plate_confidence = round(ocr_conf * 100, 1) if ocr_result else 0.0

        # Build the event — bbox is the vehicle bbox (approximate from plate),
        # plateBbox is the actual plate bounding box
        plate_bbox = self._xyxy_to_bbox(best["xyxy"])

        # Approximate vehicle bbox — slightly larger than plate
        vehicle_bbox = self._expand_bbox(plate_bbox, scale=1.5)

        event = {
            "cameraId": camera_id,
            "timestamp": timestamp,
            "plateNumber": plate_number,
            "plateConfidence": plate_confidence,
            "vehicleType": vehicle_type,
            "vehicleConfidence": vehicle_confidence,
            "bbox": vehicle_bbox,
            "plateBbox": plate_bbox,
        }
        return event

    def detect_and_annotate(
        self,
        image_bytes: bytes,
        *,
        camera_id: str = "CAM-001",
        timestamp: Optional[str] = None,
        output_path: Optional[Path] = None,
        draw_ocr_text: bool = True,
    ) -> dict:
        """Run detection and save annotated image with bounding boxes + OCR text.

        Returns the same event dict as detect().
        """
        event = self.detect(
            image_bytes,
            camera_id=camera_id,
            timestamp=timestamp,
        )

        # Load image and draw
        img = self._bytes_to_pil(image_bytes)
        if img is None:
            return event

        # Draw plate bbox in red
        draw = ImageDraw.Draw(img)
        if event.get("plateBbox"):
            pb = event["plateBbox"]
            draw.rectangle(
                [pb["x"], pb["y"], pb["x"] + pb["width"], pb["y"] + pb["height"]],
                outline=(255, 0, 0),
                width=3,
            )
            # Draw text near the bbox
            if draw_ocr_text and event.get("plateNumber"):
                text = f"{event['plateNumber']} ({event['plateConfidence']:.0f}%)"
                draw.text(
                    (pb["x"], max(0, pb["y"] - 25)),
                    text,
                    fill=(255, 255, 255),
                )

        if output_path:
            img.save(output_path)

        return event

    # --- Internal helpers ---

    @staticmethod
    def _bytes_to_pil(data: bytes) -> Optional[Image.Image]:
        try:
            return Image.open(io.BytesIO(data)).convert("RGB")
        except Exception:
            return None

    def _extract_plate_candidates(
        self, results, img_size: tuple[int, int]
    ) -> list[dict]:
        """Extract license plate detections from YOLO results.

        Returns list of dicts with xyxy (pixel coords), confidence, and
        normalized center for sorting.
        """
        candidates = []
        for result in results:
            if result.boxes is None:
                continue
            for box in result.boxes:
                # Class 0 = license_plate (from our data.yaml)
                cls = int(box.cls[0])
                if cls != 0:
                    continue
                conf = float(box.conf[0])
                if conf < 0.25:
                    continue
                # xyxy in pixel coordinates
                xyxy = box.xyxy[0].tolist()
                candidates.append({
                    "xyxy": xyxy,
                    "confidence": conf,
                    "class": cls,
                })
        return candidates

    @staticmethod
    def _crop_plate(img: Image.Image, xyxy: list[float]) -> Image.Image:
        """Crop plate region from PIL image, with padding."""
        x1, y1, x2, y2 = [int(v) for v in xyxy]
        # Add small padding
        pad = 10
        x1 = max(0, x1 - pad)
        y1 = max(0, y1 - pad)
        x2 = min(img.width, x2 + pad)
        y2 = min(img.height, y2 + pad)
        return img.crop((x1, y1, x2, y2))

    def _run_ocr(self, crop: Image.Image) -> Optional[dict]:
        """Run EasyOCR on a plate crop. Returns dict with text and confidence."""
        if self.reader is None:
            return None

        # Convert to numpy for EasyOCR
        arr = np.array(crop)

        try:
            results = self.reader.readtext(arr)
        except Exception:
            return None

        if not results:
            return None

        # Take the result with highest confidence
        best = max(results, key=lambda r: r[2])
        text, conf = best[1], best[2]

        # Clean up text — remove spaces, keep alphanumeric
        cleaned = "".join(c for c in text if c.isalnum())

        return {
            "text": cleaned if cleaned else text,
            "confidence": conf,
            "raw_text": text,
        }

    @staticmethod
    def _xyxy_to_bbox(xyxy: list[float]) -> dict:
        """Convert [x1, y1, x2, y2] to BoundingBox {x, y, width, height}."""
        x1, y1, x2, y2 = xyxy
        return {
            "x": float(x1),
            "y": float(y1),
            "width": float(x2 - x1),
            "height": float(y2 - y1),
        }

    @staticmethod
    def _expand_bbox(bbox: dict, scale: float = 1.5) -> dict:
        """Expand a bbox by a scale factor (centered)."""
        w = bbox["width"]
        h = bbox["height"]
        cx = bbox["x"] + w / 2
        cy = bbox["y"] + h / 2
        new_w = w * scale
        new_h = h * scale
        return {
            "x": float(cx - new_w / 2),
            "y": float(cy - new_h / 2),
            "width": float(new_w),
            "height": float(new_h),
        }

    def _empty_event(self, camera_id: str, timestamp: str) -> dict:
        """Return an empty detection event when no plate is found."""
        return {
            "cameraId": camera_id,
            "timestamp": timestamp,
            "plateNumber": "",
            "plateConfidence": 0.0,
            "vehicleType": "Car",
            "vehicleConfidence": 0.0,
            "bbox": {"x": 0, "y": 0, "width": 0, "height": 0},
            "plateBbox": None,
        }


# --- Module-level singleton for backend use ---

_detector: Optional[PlateDetector] = None


def get_detector() -> PlateDetector:
    """Lazy initializer for the backend — creates detector on first use."""
    global _detector
    if _detector is None:
        model_path = Path(__file__).resolve().parents[2] / "runs" / "detect" / "ml" / "runs" / "sih_smoke_test" / "weights" / "best.pt"
        if not model_path.exists():
            # Fallback — try relative path from project root
            model_path = Path("ml/runs/sih_smoke_test/weights/best.pt")
        _detector = PlateDetector(str(model_path))
    return _detector


def reset_detector() -> None:
    """Force re-creation of the detector (useful for testing)."""
    global _detector
    _detector = None
