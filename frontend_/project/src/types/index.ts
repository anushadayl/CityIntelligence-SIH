/**
 * Core domain types for the City Intelligence platform.
 *
 * These types define the contract between the frontend and the
 * AI inference layer (YOLO vehicle/plate detection + EasyOCR).
 * DEMO MODE and LIVE AI MODE both produce data conforming to
 * these shapes — see src/services/aiEngine.ts for the boundary.
 */

export type VehicleType = "Car" | "SUV" | "Motorcycle" | "Bus" | "Truck" | "Auto";

export type DetectionStatus = "CONFIRMED" | "LOW CONFIDENCE" | "REJECTED";

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Camera {
  id: string;
  label: string;
  corridor: string;
  latitude: number;
  longitude: number;
  /** Position on the abstracted city map SVG (0-560 x, 0-400 y). */
  mapX: number;
  mapY: number;
  status: "ONLINE" | "OFFLINE" | "DEGRADED";
  videoSrc?: string;
  videoSrcs?: string[];
}

/**
 * A single raw inference result for one frame, as emitted by the
 * detection pipeline (mock replay generator in DEMO MODE, or a real
 * YOLO + EasyOCR backend in LIVE AI MODE). This is the exact shape
 * the backend should POST/stream to the frontend.
 */
export interface RawDetectionEvent {
  cameraId: string;
  timestamp: string; // ISO or HH:mm:ss
  plateNumber: string;
  plateConfidence: number; // 0-100
  vehicleType: VehicleType;
  vehicleConfidence: number; // 0-100
  bbox: BoundingBox;
  plateBbox?: BoundingBox;
}

/** A RawDetectionEvent enriched and persisted as a city-facing record. */
export interface VehicleEvent {
  id: string;
  cameraId: string;
  timestamp: string;
  plateNumber: string;
  plateConfidence: number;
  vehicleType: VehicleType;
  vehicleConfidence: number;
  status: DetectionStatus;
  bbox?: BoundingBox;
  plateCropUrl?: string;
}

export interface TrajectoryPoint {
  cameraId: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  distanceFromPreviousKm?: number | null;
}

export interface Trajectory {
  plateNumber: string;
  vehicleType: VehicleType;
  firstSeen: string;
  lastSeen: string;
  points: TrajectoryPoint[];
}

export interface RoutePattern {
  fromCameraId: string;
  toCameraId: string;
  vehicleCount: number;
}

export interface HourlyTrafficPoint {
  hour: string; // "06", "07", ...
  volume: number;
}

export interface TrafficMetric {
  vehiclesDetected: number;
  uniquePlates: number;
  avgCameraToCameraTimeSeconds: number;
  activeCameras: number;
  totalCameras: number;
}

export type CongestionLevel = "LOW" | "MODERATE" | "HIGH";

export interface CongestionReading {
  corridor: string;
  level: CongestionLevel;
}

