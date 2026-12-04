import type { RawDetectionEvent, VehicleEvent, DetectionStatus } from "@/types";
import { DEMO_SCRIPT, AMBIENT_EVENTS, BLACKLIST_PLATES } from "@/data/demoEvents";
import { useAppStore } from "@/store/appStore";

/**
 * ============================================================
 * AI ENGINE — INTEGRATION BOUNDARY
 * ============================================================
 *
 * This module is the single seam between the frontend and vehicle /
 * plate detection. Everything above this file (components, pages,
 * store) only ever deals in RawDetectionEvent / VehicleEvent — it
 * never knows whether events came from a scripted replay or a real
 * inference server.
 *
 * To connect a real pipeline:
 *
 *   1. Stand up a Python service (FastAPI/Flask) that runs YOLO for
 *      vehicle + plate detection and EasyOCR for plate reading.
 *   2. Have it emit RawDetectionEvent objects (see src/types/index.ts)
 *      either over a WebSocket, Server-Sent Events, or by POSTing to
 *      a queue this frontend polls.
 *   3. Implement `createLiveAIEngine()` below to open that connection
 *      and forward events through the same `onDetection` callback
 *      that `createDemoAIEngine()` uses.
 *   4. Flip AI_MODE to "live" (or wire it to a settings toggle).
 *
 * No other file needs to change.
 */

export type AIMode = "demo" | "live";

/** Change this — or wire it to a UI toggle / env var — to switch modes. */
export const AI_MODE: AIMode = "demo";

export interface AIEngineHandle {
  start: () => void;
  stop: () => void;
}

export interface AIEngineOptions {
  onDetection: (event: RawDetectionEvent) => void;
  /** Called once, immediately, with background traffic for the event stream. */
  onAmbientLoad?: (events: RawDetectionEvent[]) => void;
}

let idCounter = 0;
export function toVehicleEvent(raw: RawDetectionEvent): VehicleEvent {
  const status: DetectionStatus =
    raw.plateConfidence >= 85 ? "CONFIRMED" : raw.plateConfidence >= 50 ? "LOW CONFIDENCE" : "REJECTED";

  const event: VehicleEvent = {
    id: `evt-${Date.now()}-${idCounter++}`,
    cameraId: raw.cameraId,
    timestamp: raw.timestamp,
    plateNumber: raw.plateNumber,
    plateConfidence: raw.plateConfidence,
    vehicleType: raw.vehicleType,
    vehicleConfidence: raw.vehicleConfidence,
    status,
    bbox: raw.bbox,
  };

  // Check blacklist and trigger alert
  if (BLACKLIST_PLATES.some((bp) => raw.plateNumber.toUpperCase().includes(bp.toUpperCase()))) {
    const store = useAppStore.getState();
    store.setBlacklistAlert(event);
  }

  return event;
}

/**
 * DEMO MODE engine.
 * Plays AMBIENT_EVENTS immediately, then fires DEMO_SCRIPT entries at
 * their scripted offsets. This is what backs the "DEMO REPLAY" button.
 */
function createDemoAIEngine(options: AIEngineOptions): AIEngineHandle {
  let timers: ReturnType<typeof setTimeout>[] = [];

  const start = () => {
    options.onAmbientLoad?.(AMBIENT_EVENTS);
    timers = DEMO_SCRIPT.map((scripted) =>
      setTimeout(() => {
        const { atSeconds, ...raw } = scripted;
        options.onDetection(raw);
      }, scripted.atSeconds * 1000)
    );
  };

  const stop = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  return { start, stop };
}

/**
 * LIVE AI MODE engine — stub.
 *
 * Replace the body of `start()` with a real connection, e.g.:
 *
 *   const socket = new WebSocket(import.meta.env.VITE_AI_ENGINE_WS_URL);
 *   socket.onmessage = (msg) => options.onDetection(JSON.parse(msg.data));
 *
 * or a polling fetch loop against a REST endpoint that returns
 * RawDetectionEvent[] since the last cursor.
 */
function createLiveAIEngine(options: AIEngineOptions): AIEngineHandle {
  let cancelled = false;

  const start = () => {
    // eslint-disable-next-line no-console
    console.warn(
      "[aiEngine] LIVE AI MODE has no backend connected yet. " +
        "Implement createLiveAIEngine() in src/services/aiEngine.ts."
    );
    void cancelled;
  };

  const stop = () => {
    cancelled = true;
  };

  return { start, stop };
}

export function createAIEngine(options: AIEngineOptions): AIEngineHandle {
  return AI_MODE === "live" ? createLiveAIEngine(options) : createDemoAIEngine(options);
}

