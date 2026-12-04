import type { VehicleEvent, Trajectory, TrajectoryPoint } from "@/types";
import { getCameraById } from "@/data/cameras";
import { DEMO_TRAJECTORIES } from "@/data/trajectories";

/**
 * Cross-camera trajectory reconstruction.
 *
 * In DEMO MODE this simply looks up pre-authored trajectories so the
 * scripted replay is deterministic for a live judged presentation.
 *
 * `buildTrajectoryFromEvents` is the real implementation path: given
 * a stream of VehicleEvent records (as produced by aiEngine + stored
 * in appStore), it groups by plate number, orders by timestamp, and
 * computes straight-line distance between consecutive camera
 * positions as a stand-in for road-network distance. Swap
 * `haversineKm` for a routing-engine call (e.g. OSRM) for production
 * accuracy.
 */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function buildTrajectoryFromEvents(plateNumber: string, events: VehicleEvent[]): Trajectory | null {
  const forPlate = events
    .filter((e) => e.plateNumber === plateNumber)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  if (forPlate.length === 0) return null;

  const points: TrajectoryPoint[] = [];
  let prev: { lat: number; lon: number } | null = null;

  for (const ev of forPlate) {
    const cam = getCameraById(ev.cameraId);
    if (!cam) continue;
    const distance = prev ? haversineKm(prev.lat, prev.lon, cam.latitude, cam.longitude) : null;
    points.push({
      cameraId: ev.cameraId,
      timestamp: ev.timestamp,
      latitude: cam.latitude,
      longitude: cam.longitude,
      distanceFromPreviousKm: distance !== null ? Math.round(distance * 10) / 10 : null,
    });
    prev = { lat: cam.latitude, lon: cam.longitude };
  }

  return {
    plateNumber,
    vehicleType: forPlate[0].vehicleType,
    firstSeen: forPlate[0].timestamp,
    lastSeen: forPlate[forPlate.length - 1].timestamp,
    points,
  };
}

export function getDemoTrajectory(plateNumber: string): Trajectory | undefined {
  return DEMO_TRAJECTORIES[plateNumber];
}

export function listKnownPlates(): string[] {
  return Object.keys(DEMO_TRAJECTORIES);
}

