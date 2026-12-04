"""Inference endpoints — YOLO + EasyOCR pipeline.

Pipeline:
    frame -> YOLO plate detection -> plate crop -> EasyOCR -> RawDetectionEvent

"""

from __future__ import annotations

import io
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from PIL import Image

from ..inference import get_detector
from ..schemas import RawDetectionEvent

router = APIRouter(prefix="/api/v1/detect", tags=["detect"])


@router.post("/frame", response_model=RawDetectionEvent, summary="Run ANPR detection on one frame")
async def detect_frame(
    file: UploadFile = File(..., description="image (jpg/png) with a visible plate"),
    camera_id: str = Form(..., description="camera ID, e.g. 'CAM-001'"),
    timestamp: Optional[str] = Form(None, description="optional ISO timestamp"),
) -> RawDetectionEvent:
    """
    Accepts a frame + camera metadata and runs YOLO + EasyOCR inference.

    Returns a RawDetectionEvent matching the frontend contract.
    """
    # Validate the upload
    if file.filename and not file.filename.lower().endswith((".jpg", ".jpeg", ".png", ".bmp")):
        raise HTTPException(status_code=400, detail=f"unsupported image type: {file.filename}")

    # Read image bytes
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="empty image file")

    # Run inference
    detector = get_detector()
    result = detector.detect(
        contents,
        camera_id=camera_id,
        timestamp=timestamp,
    )

    # Convert to Pydantic model for validation
    try:
        event = RawDetectionEvent(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"failed to construct event: {e}")

    return event