"""
Pydantic schemas for the SIH26127 AI engine.

These mirror the frontend contract exactly — see
frontend:/project/src/types/index.ts. Field names are intentionally
camelCase so events produced here can be consumed by the React app
without transformation.

The frontend types are:

    BoundingBox { x, y, width, height }
    RawDetectionEvent {
      cameraId, timestamp, plateNumber, plateConfidence (0-100),
      vehicleType ("Car"|"SUV"|"Motorcycle"|"Bus"|"Truck"|"Auto"),
      vehicleConfidence (0-100), bbox, plateBbox?
    }
    VehicleEvent, TrajectoryPoint, Trajectory (see types/index.ts)

When compatible YOLO weights and the optional EasyOCR runtime are configured, every emitted event
must satisfy RawDetectionEvent below — this file is the single source of
truth for that wire format.
"""

from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel, Field

# --- Enums mirrored from the frontend ---

VehicleType = Literal["Car", "SUV", "Motorcycle", "Bus", "Truck", "Auto"]
DetectionStatus = Literal["CONFIRMED", "LOW CONFIDENCE", "REJECTED"]


class BoundingBox(BaseModel):
    """Pixel bounding box. x/y = top-left corner (matches frontend BoundingBox)."""

    x: float = Field(ge=0, description="top-left x (pixels)")
    y: float = Field(ge=0, description="top-left y (pixels)")
    width: float = Field(gt=0, description="box width (pixels)")
    height: float = Field(gt=0, description="box height (pixels)")


class RawDetectionEvent(BaseModel):
    """
    The wire event the AI engine emits per frame with a detection.

    Exact shape of frontend RawDetectionEvent in src/types/index.ts.
    plateConfidence / vehicleConfidence are 0-100, matching the frontend.
    """

    cameraId: str
    timestamp: str  # ISO 8601 or "HH:mm:ss"
    plateNumber: str
    plateConfidence: float = Field(ge=0, le=100)
    vehicleType: VehicleType
    vehicleConfidence: float = Field(ge=0, le=100)
    bbox: BoundingBox
    plateBbox: Optional[BoundingBox] = None


class VehicleEvent(BaseModel):
    """Frontend VehicleEvent — enriched, persisted view of a RawDetectionEvent."""

    id: str
    cameraId: str
    timestamp: str
    plateNumber: str
    plateConfidence: float = Field(ge=0, le=100)
    vehicleType: VehicleType
    vehicleConfidence: float = Field(ge=0, le=100)
    status: DetectionStatus
    bbox: Optional[BoundingBox] = None
    plateCropUrl: Optional[str] = None


class TrajectoryPoint(BaseModel):
    """Frontend TrajectoryPoint — a vehicle sighting at one camera."""

    cameraId: str
    timestamp: str
    latitude: float
    longitude: float
    distanceFromPreviousKm: Optional[float] = None


class Trajectory(BaseModel):
    """Frontend Trajectory — reconstructed route of one plate across cameras."""

    plateNumber: str
    vehicleType: VehicleType
    firstSeen: str
    lastSeen: str
    points: List[TrajectoryPoint]


# --- Request models for the inference endpoints ---

class FrameInferenceRequest(BaseModel):
    """
    Metadata for an inference request; the image bytes travel as
    multipart/form-data alongside it (see api/detect.py).
    """

    cameraId: str
    timestamp: Optional[str] = None
