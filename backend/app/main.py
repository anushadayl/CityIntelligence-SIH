"""
SIH26127 — City-Wide AI Engine backend (FastAPI).

Run from this directory:

    uvicorn app.main:app --reload

Endpoints
    GET  /health                 service status
    POST /api/v1/detect/frame    run inference when compatible weights are configured
    POST /api/v1/events          ingest RawDetectionEvent (contract check)
    GET  /api/v1/events/recent   recently ingested events
    GET  /api/v1/events/stream   SSE channel for live detections (heartbeat only)

Design notes
    * Frame inference requires a compatible local YOLO weights file configured through AI_ENGINE_MODEL_PATH. The event contract is testable via POST /api/v1/events.
    * The wire format mirrors frontend:/project/src/types/index.ts
      (RawDetectionEvent) one-to-one — see app/schemas.py.
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import __version__
from .api import detect, stream
from .core.config import settings
from .inference import get_detector

app = FastAPI(
    title="SIH26127 ANPR AI Engine",
    version=__version__,
    description=(
        "Backend for multi-camera ANPR trajectory tracking and urban traffic "
        "analytics. YOLO + EasyOCR pipeline ready."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(detect.router)
app.include_router(stream.router)


@app.get("/health", tags=["meta"])
async def health() -> dict:
    # Check if detector is ready
    try:
        detector = get_detector()
        inference_ready = detector.ocr_available
    except Exception:
        inference_ready = False

    return {
        "status": "ok",
        "service": "sih26127-anpr-backend",
        "version": __version__,
        "inference": "yolo+easyocr" if inference_ready else "degraded",
        "ocr_available": inference_ready,
    }

