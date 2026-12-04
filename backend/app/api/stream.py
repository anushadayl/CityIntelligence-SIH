"""Event ingestion + streaming endpoints.

These routes define the *contract* between the AI engine and the frontend
before any model exists:

  * POST /api/v1/events       — ingest a RawDetectionEvent (validates it against
                                the exact shape the React app consumes; kept in
                                a small in-memory ring buffer, no persistence).
  * GET  /api/v1/events/recent — read back recently ingested events.
  * GET  /api/v1/events/stream — Server-Sent Events channel. The real pipeline
                                will push RawDetectionEvent JSON here; for now
                                it only emits heartbeats (no fake events).

Later, the trajectory engine (frontend src/services/trajectoryEngine.ts)
will consume these events to reconstruct routes across cameras.
"""

from __future__ import annotations

import asyncio
import json
from collections import deque
from typing import List

from fastapi import APIRouter, Query, Request
from fastapi.responses import StreamingResponse

from ..core.config import settings
from ..schemas import RawDetectionEvent

router = APIRouter(prefix="/api/v1", tags=["events"])

# In-memory ring buffer of recently ingested events (contract testing only).
_recent: deque = deque(maxlen=settings.max_recent_events)


@router.post("/events", response_model=RawDetectionEvent, status_code=201,
             summary="Ingest a RawDetectionEvent (contract validation)")
async def ingest_event(event: RawDetectionEvent) -> RawDetectionEvent:
    """Accept an event shaped exactly like the frontend's RawDetectionEvent.

    FastAPI validates the payload against the schema before this runs, so a
    422 means the caller does not match the frontend wire format.
    """
    _recent.appendleft(event)
    return event


@router.get("/events/recent", response_model=List[RawDetectionEvent],
            summary="Most recently ingested events")
async def recent_events(limit: int = Query(20, ge=1, le=200)) -> List[RawDetectionEvent]:
    return list(_recent)[:limit]


@router.get("/events/stream", summary="Server-Sent Events stream for live detections")
async def stream_events(request: Request) -> StreamingResponse:
    """SSE channel the frontend will subscribe to in LIVE AI MODE.

    Currently emits only `heartbeat` comments so clients can verify the
    connection. Real RawDetectionEvent frames get pushed here once the
    inference pipeline exists — nothing fake is generated meanwhile.
    """

    async def event_generator():
        while True:
            if await request.is_disconnected():
                break
            yield ": heartbeat\n\n"
            await asyncio.sleep(15)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )