import type { RawDetectionEvent, VehicleType, BoundingBox } from "@/types";

/**
 * DEMO MODE replay script.
 *
 * Tells the story: a vehicle (DEMO-VEHICLE-01) is detected at Junction A (CAM-01),
 * then the SAME plate is detected at Junction B (CAM-02) — cross-camera match.
 *
 * The bounding boxes are pre-computed from illustrative scripted replay data
 * placed in public/data/videos/. Plate crops are also pre-saved.
 */
export interface ScriptedDetection extends RawDetectionEvent {
  atSeconds: number;
}

// Optional local demo plate-crop paths
export const PLATE_CROPS: Record<string, string> = {
  "CAM-01_DEMO-VEHICLE-01": "/data/plates/DEMO-VEHICLE-01_cam01.jpg",
  "CAM-02_DEMO-VEHICLE-01": "/data/plates/DEMO-VEHICLE-01_cam02.jpg",
};

/** The hero plate that appears on both cameras — placeholder example for scripted demo.
 *  This is placeholder demo text; it is not a live OCR result.
 *  NOTE: The demo story assumes the SAME vehicle appears at both junctions,
 *  so we use the placeholder text as the hero plate.
 */
export const HERO_PLATE = "DEMO-VEHICLE-01";

/** Simple controlled blacklist for the demo. The hero plate is blacklisted.
 *  When this plate is detected, a VEHICLE ALERT is shown.
 */
export const BLACKLIST_PLATES = ["DEMO-VEHICLE-01", "DEMO-VEHICLE-01"];

/**
 * Full demo sequence (2-minute replay):
 *  0s   — Demo starts, Camera 1 feed begins cycling
 *  3s   — YOLO detects vehicle on CAM-01
 *  5s   — EasyOCR reads plate DEMO-VEHICLE-01 on CAM-01 (92.4% conf)
 *  8s   — CAM-01 event appears in stream
 *  12s  — Camera feed switches to CAM-02 (Junction B)
 *  15s  — YOLO detects vehicle on CAM-02
 *  17s  — EasyOCR reads plate DEMO-VEHICLE-01 on CAM-02 (91.7% conf)
 *  20s  — CROSS-CAMERA MATCH FOUND
 *  22s  — Trajectory drawn on map
 *  25s  — Analytics update
 */
export const DEMO_SCRIPT: ScriptedDetection[] = [
  // CAMERA 1 — JUNCTION A detection
  {
    atSeconds: 3,
    cameraId: "CAM-01",
    timestamp: "10:03:12",
    plateNumber: HERO_PLATE,
    plateConfidence: 92.4,
    vehicleType: "Car" as VehicleType,
    vehicleConfidence: 96.1,
    bbox: { x: 0.28, y: 0.44, width: 0.34, height: 0.28 } as BoundingBox,
    plateBbox: { x: 0.44, y: 0.52, width: 0.16, height: 0.07 } as BoundingBox,
  },
  // CAMERA 2 — JUNCTION B detection (SAME PLATE)
  {
    atSeconds: 15,
    cameraId: "CAM-02",
    timestamp: "10:11:47",
    plateNumber: HERO_PLATE,
    plateConfidence: 91.7,
    vehicleType: "Car" as VehicleType,
    vehicleConfidence: 95.8,
    bbox: { x: 0.32, y: 0.42, width: 0.30, height: 0.26 } as BoundingBox,
    plateBbox: { x: 0.46, y: 0.50, width: 0.14, height: 0.06 } as BoundingBox,
  },
];

/** Background traffic for the event stream. */
export const AMBIENT_EVENTS: RawDetectionEvent[] = [
  {
    cameraId: "CAM-03",
    timestamp: "10:01:22",
    plateNumber: "DEMO-VEHICLE-07",
    plateConfidence: 94.1,
    vehicleType: "Motorcycle",
    vehicleConfidence: 91.0,
    bbox: { x: 0.4, y: 0.5, width: 0.12, height: 0.14 },
  },
  {
    cameraId: "CAM-05",
    timestamp: "10:02:08",
    plateNumber: "DEMO-VEHICLE-03",
    plateConfidence: 97.6,
    vehicleType: "SUV",
    vehicleConfidence: 96.3,
    bbox: { x: 0.3, y: 0.45, width: 0.24, height: 0.2 },
  },
  {
    cameraId: "CAM-01",
    timestamp: "10:00:45",
    plateNumber: "DEMO-VEHICLE-04",
    plateConfidence: 71.4,
    vehicleType: "Car",
    vehicleConfidence: 88.1,
    bbox: { x: 0.2, y: 0.4, width: 0.2, height: 0.16 },
  },
  {
    cameraId: "CAM-02",
    timestamp: "10:04:33",
    plateNumber: "DEMO-VEHICLE-05",
    plateConfidence: 88.2,
    vehicleType: "Car",
    vehicleConfidence: 93.5,
    bbox: { x: 0.35, y: 0.48, width: 0.18, height: 0.15 },
  },
  {
    cameraId: "CAM-03",
    timestamp: "10:05:17",
    plateNumber: "DEMO-VEHICLE-06",
    plateConfidence: 95.3,
    vehicleType: "Car",
    vehicleConfidence: 94.2,
    bbox: { x: 0.25, y: 0.42, width: 0.22, height: 0.17 },
  },
];

export const VEHICLE_TYPES: VehicleType[] = ["Car", "SUV", "Motorcycle", "Bus", "Truck", "Auto"];

export const SAMPLE_PLATES = [
  "DEMO-VEHICLE-01",
  "DEMO-VEHICLE-02",
  "DEMO-VEHICLE-03",
  "DEMO-VEHICLE-04",
  "DEMO-VEHICLE-05",
  "DEMO-VEHICLE-07",
  "DEMO-VEHICLE-08",
  "DEMO-VEHICLE-06",
  "DEMO-VEHICLE-09",
  "DEMO-VEHICLE-10",
];




