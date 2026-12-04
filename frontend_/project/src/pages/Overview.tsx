import React, { useMemo, useState, useEffect } from "react";
import {
  Play,
  RotateCcw,
  MapPin,
  ArrowRight,
  AlertTriangle,
  Camera,
} from "lucide-react";
import { useAppStore } from "@/store/appStore";
import { getCameraById } from "@/data/cameras";
import { CameraFeed } from "@/components/camera/CameraFeed";
import { CityMap } from "@/components/map/CityMap";
import { EventStream } from "@/components/events/EventStream";
import { Button, Panel, Label } from "@/components/ui/Primitives";
import { YOLO_OCR_RESULTS } from "@/data/yolo_ocr_results";
import type { VehicleEvent } from "@/types";

interface Overlay {
  vehicleBox?: import("@/types").BoundingBox;
  plateBox?: import("@/types").BoundingBox;
  plateNumber?: string;
  plateConfidence?: number;
  vehicleConfidence?: number;
  vehicleLabel?: string;
  ocrResolved?: boolean;
  plateCropUrl?: string;
  cameraLabel?: string;
  timestamp?: string;
}

export {};

/** Demo placeholder metadata for CAM-01 for the scripted replay */
const CAM01_OCR = YOLO_OCR_RESULTS.cameras["CAM-01"];
/** Demo placeholder metadata for CAM-02 for the scripted replay */
const CAM02_OCR = YOLO_OCR_RESULTS.cameras["CAM-02"];

/**
 * Overview page — demo tells the story:
 *   CAM-01 (Junction A) detects DEMO-VEHICLE-01 → CAM-02 (Junction B) detects same plate
 *   → cross-camera match → trajectory on map → analytics update
 *
 * Visual design: clean control-room aesthetic.
 * Camera feed is the hero. Match banner is clear and prominent.
 */
export function OverviewPage({ onInspect }: { onInspect: (e: VehicleEvent) => void }) {
  const allEvents = useAppStore((s) => s.events);
  const { demo, startDemo, stopDemo, blacklistAlert } = useAppStore();
  const t = demo.elapsed;
  const [showMatchBanner, setShowMatchBanner] = useState(false);

  // Active camera set: CAM-01 from start, CAM-02 after 12s
  const activeCameraIds = useMemo(() => {
    const ids: string[] = ["CAM-01"];
    if (t >= 12) ids.push("CAM-02");
    return ids;
  }, [t]);

  const trajectoryProgress = t >= 22 ? Math.min(1, (t - 22) / 2) : 0;

  // Hero plate comes from placeholder demo metadata on CAM-01’s image.
  const heroPlate = CAM01_OCR?.ocr_text ?? "DEMO-VEHICLE-01";
  const heroPlateConfidence = CAM01_OCR?.ocr_confidence;

  // Match detected when the same plate appears on both cameras
  const matchFound =
    allEvents.some((e) => e.cameraId === "CAM-01" && e.plateNumber === heroPlate) &&
    allEvents.some((e) => e.cameraId === "CAM-02" && e.plateNumber === heroPlate);

  useEffect(() => {
    if (matchFound && !showMatchBanner) {
      setShowMatchBanner(true);
      window.dispatchEvent(new CustomEvent('match-found', {
        detail: { plate: heroPlate, from: "CAM-01", to: "CAM-02" }
      }));
    }
  }, [matchFound, showMatchBanner]);

  const newIds = useMemo(() => {
    return allEvents
      .filter((e) => e.plateNumber === heroPlate)
      .map((e) => e.id);
  }, [allEvents]);

  // Detection overlay using placeholder demo metadata results
  const overlay = useMemo(() => {
    if (t < 3) return undefined;

    if (t < 12) {
      if (!CAM01_OCR?.plate_detected) return undefined;
      return {
        vehicleBox: CAM01_OCR.bbox_normalized,
        plateBox: CAM01_OCR.bbox_normalized,
        plateNumber: CAM01_OCR.ocr_text ?? "---",
        plateConfidence: Math.round((CAM01_OCR.ocr_confidence ?? 0) * 100),
        vehicleConfidence: Math.round(CAM01_OCR.yolo_confidence * 100),
        vehicleLabel: "Car",
        ocrResolved: true,
        plateCropUrl: "/data/videos/cam-01-junction-a_ocr.jpg",
        cameraLabel: "CAM-01",
        timestamp: "10:03:12",
      };
    }
    if (!CAM02_OCR?.plate_detected) return undefined;
    return {
      vehicleBox: CAM02_OCR.bbox_normalized,
      plateBox: CAM02_OCR.bbox_normalized,
      plateNumber: CAM02_OCR.ocr_text ?? "---",
      plateConfidence: Math.round((CAM02_OCR.ocr_confidence ?? 0) * 100),
      vehicleConfidence: Math.round(CAM02_OCR.yolo_confidence * 100),
      vehicleLabel: "Car",
      ocrResolved: true,
      plateCropUrl: "/data/videos/cam-02-junction-b_ocr.jpg",
      cameraLabel: "CAM-02",
      timestamp: "10:11:47",
    };
  }, [t]);

  return (
    <div className="flex flex-col gap-3">
      {/* HERO: CAMERAS — large, side-by-side */}
      <div className="grid grid-cols-2 gap-3">
        {/* CAMERA 01 */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-ink bg-black/55 px-2 py-0.5 rounded border border-white/10 tracking-wide">
              CAMERA 01
            </span>
            <span className="font-mono text-[10.5px] text-muted tracking-wide">JUNCTION A</span>
          </div>
          <CameraFeed camera={getCameraById("CAM-01")!} overlay={t < 12 ? overlay : undefined} />
        </div>

        {/* CAMERA 02 */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-ink bg-black/55 px-2 py-0.5 rounded border border-white/10 tracking-wide">
              CAMERA 02
            </span>
            <span className="font-mono text-[10.5px] text-muted tracking-wide">JUNCTION B</span>
          </div>
          <CameraFeed camera={getCameraById("CAM-02")!} overlay={t >= 12 ? overlay : undefined} />
        </div>
      </div>

      {/* MATCH FOUND — prominent */}
      {showMatchBanner && (
        <Panel className="mx-0 px-5 py-3.5 bg-amber/10 border-amber/30 animate-[fadeIn_0.5s_ease-out]">
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-center">
              <div className="w-9 h-9 bg-green rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-bold">✓</span>
              </div>
              <span className="font-mono text-[9.5px] text-green mt-1 tracking-wider uppercase">
                MATCH FOUND
              </span>
            </div>

            <div className="flex items-center gap-3 flex-1">
              <span className="font-mono text-xl text-ink tracking-wider">{heroPlate}</span>
              <span className="text-green font-mono text-[10.5px] bg-green/10 px-1.5 py-0.5 rounded border border-green/20">
                RECOGNIZED
              </span>
            </div>

            <div className="flex items-center gap-2 text-muted font-mono text-[11px] border-t border-border pt-2.5 ml-2">
              <span className="text-ink">Junction A</span>
              <span className="text-dim">·</span>
              <span className="text-ink">10:03 AM</span>
              <ArrowRight size={12} className="text-amber mx-1" />
              <span className="text-ink">Junction B</span>
              <span className="text-dim">·</span>
              <span className="text-ink">10:11 AM</span>
            </div>

            <div className="flex items-center gap-2 text-green font-mono text-[11px] bg-green/5 px-2.5 py-1 rounded border border-green/20 ml-2">
              <span>Travel time:</span>
              <span className="text-green text-[12px] font-bold">8m 00s</span>
            </div>
          </div>
        </Panel>
      )}

      {/* TRAJECTORY MAP */}
      <CityMap
        activeCameraIds={activeCameraIds}
        trajectory={{ fromCameraId: "CAM-01", toCameraId: "CAM-02", progress: trajectoryProgress }}
      />

      {/* FOUR ANALYTICS CARDS — compact */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-panel border border-border rounded p-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-muted text-[10px] tracking-wide">VEHICLES TRACKED</span>
          </div>
          <div className="font-mono text-2xl font-bold text-ink tracking-wider">{allEvents.length}</div>
        </div>
        <div className="bg-panel border border-border rounded p-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-muted text-[10px] tracking-wide">CROSS-CAMERA MATCHES</span>
          </div>
          <div className="font-mono text-2xl font-bold text-ink tracking-wider">0</div>
        </div>
        <div className="bg-panel border border-border rounded p-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-muted text-[10px] tracking-wide">AVG TRAVEL TIME</span>
          </div>
          <div className="font-mono text-2xl font-bold text-ink tracking-wider">--</div>
        </div>
        <div className="bg-panel border border-border rounded p-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-muted text-[10px] tracking-wide">CONGESTION</span>
          </div>
          <div className="font-mono text-2xl font-bold text-green tracking-wider">LOW</div>
        </div>
      </div>
    </div>
  );
}


