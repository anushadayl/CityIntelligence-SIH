import type { Trajectory } from "@/types";
import { getCameraById } from "./cameras";

function point(cameraId: string, timestamp: string, distanceFromPreviousKm: number | null) {
  const cam = getCameraById(cameraId);
  return {
    cameraId,
    timestamp,
    latitude: cam?.latitude ?? 0,
    longitude: cam?.longitude ?? 0,
    distanceFromPreviousKm,
  };
}

/**
 * Reconstructed trajectories for DEMO MODE. In LIVE AI MODE these are
 * produced by src/services/trajectoryEngine.ts from a stream of
 * VehicleEvent records grouped by plateNumber.
 */
export const DEMO_TRAJECTORIES: Record<string, Trajectory> = {
  "DEMO-VEHICLE-02": {
    plateNumber: "DEMO-VEHICLE-02",
    vehicleType: "Car",
    firstSeen: "14:32:08",
    lastSeen: "14:41:26",
    points: [
      point("CAM-04", "14:32:08", null),
      point("CAM-05", "14:36:44", 3.1),
      point("CAM-06", "14:41:26", 4.3),
    ],
  },
  "DEMO-VEHICLE-03": {
    plateNumber: "DEMO-VEHICLE-03",
    vehicleType: "SUV",
    firstSeen: "14:12:03",
    lastSeen: "14:40:51",
    points: [
      point("CAM-01", "14:12:03", null),
      point("CAM-02", "14:24:37", 5.8),
      point("CAM-03", "14:40:51", 6.2),
    ],
  },
  "DEMO-VEHICLE-04": {
    plateNumber: "DEMO-VEHICLE-04",
    vehicleType: "Car",
    firstSeen: "14:38:52",
    lastSeen: "14:38:52",
    points: [point("CAM-02", "14:38:52", null)],
  },
};


