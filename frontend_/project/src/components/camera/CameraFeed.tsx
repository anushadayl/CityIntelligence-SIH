import React, { useState, useEffect, useRef } from "react";
import type { Camera } from "@/types";
import { StatusDot } from "@/components/ui/Primitives";
import { VehicleBox, PlateBox } from "@/components/detection/DetectionOverlay";

type Overlay = {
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
};

interface DetectionOverlayState {
  vehicleBox?: import("@/types").BoundingBox;
  plateBox?: import("@/types").BoundingBox;
  plateNumber?: string;
  plateConfidence?: number;
  vehicleConfidence?: number;
  vehicleLabel?: string;
  ocrResolved?: boolean;
  plateCropUrl?: string;
}

/**
 * The primary camera panel.
 *
 * If `camera.videoSrc` or `camera.videoSrcs` resolves to real files placed under
 * /public/data/videos, the images display with a 3s auto-cycle through the srcs array.
 * If no source is available this renders a lightweight simulated scene.
 */
export function CameraFeed({
  camera,
  overlay,
  simulateVehicleX,
}: {
  camera: Camera;
  overlay?: DetectionOverlayState;
  simulateVehicleX?: number;
}) {
  const [currentSrc, setCurrentSrc] = useState<string | null>(
    camera.videoSrc ?? (camera.videoSrcs?.[0] ?? null)
  );
  const [failed, setFailed] = useState(false);
  const idxRef = useRef<number>(camera.videoSrc ? 0 : (camera.videoSrcs ? 1 : 0));
  const srcs = camera.videoSrc ? [camera.videoSrc] : camera.videoSrcs;

  // Cycle through images every 3 seconds (keep both junctions alive)
  useEffect(() => {
    if (!srcs || srcs.length <= 1) return;
    const timer = setInterval(() => {
      idxRef.current = (idxRef.current + 1) % srcs.length;
      setCurrentSrc(srcs[idxRef.current]);
      setFailed(false);
    }, 3000);
    return () => clearInterval(timer);
  }, [srcs?.length]);

  const showReal = currentSrc && !failed;

  return (
    <div className="relative w-full aspect-video bg-[#101214] border border-border rounded overflow-hidden">
      {showReal ? (
        <img
          key={currentSrc}
          className="w-full h-full object-cover"
          src={currentSrc}
          alt={`${camera.id} feed`}
          onError={() => {
            setFailed(true);
            const next = (idxRef.current + 1) % srcs!.length;
            idxRef.current = next;
            setCurrentSrc(srcs![next]);
          }}
        />
      ) : (
        <SimulatedScene vehicleX={simulateVehicleX ?? 0.08} />
      )}

      {overlay?.vehicleBox && (
        <VehicleBox
          box={overlay.vehicleBox}
          label={overlay.vehicleLabel ?? "vehicle"}
          confidence={overlay.vehicleConfidence ?? 0}
          visible
        />
      )}
      {overlay?.plateBox && (
        <PlateBox
          box={overlay.plateBox}
          plateNumber={overlay.plateNumber ?? ""}
          confidence={overlay.plateConfidence ?? 0}
          resolved={!!overlay.ocrResolved}
          visible
          plateCropUrl={overlay.plateCropUrl}
          cameraId={camera.id}
          timestamp={overlay.plateNumber ? (camera.id === "CAM-01" ? "10:03:12" : "10:11:47") : undefined}
        />
      )}

      <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
        <span className="font-mono text-[11px] text-ink bg-black/60 px-2 py-0.5 rounded border border-white/10">
          {camera.id}
        </span>
        <span className="font-mono text-[10px] text-muted">{camera.label.split(" — ")[0]}</span>
      </div>
      <div className="absolute top-3 right-3 flex items-center gap-1.5 pointer-events-none">
        <span className="font-mono text-[10px] text-green bg-black/60 px-1.5 py-0.5 rounded border border-green/20">
          LIVE
        </span>
      </div>

    </div>
  );
}

/** Fallback scene used whenever no real footage is present for a camera. */
function SimulatedScene({ vehicleX }: { vehicleX: number }) {
  return (
    <>
      <svg width="100%" height="100%" viewBox="0 0 400 225" preserveAspectRatio="none" className="absolute inset-0">
        <rect x="0" y="120" width="400" height="105" fill="#1b1d1f" />
        <rect x="0" y="120" width="400" height="2" fill="#2c2f32" />
        {Array.from({ length: 9 }).map((_, i) => (
          <rect key={i} x={i * 48 - 10} y="170" width="26" height="4" fill="#3a3d40" opacity={0.7} />
        ))}
        <rect x="0" y="0" width="400" height="120" fill="#131517" />
        <rect x="30" y="20" width="18" height="60" fill="#191b1d" />
        <rect x="340" y="10" width="22" height="80" fill="#191b1d" />
      </svg>
      <div
        className="absolute top-[62%] transition-[left] duration-[2400ms]"
        style={{ left: `${vehicleX * 100}%`, transform: "translate(-10%, -50%)" }}
      >
        <svg width="72" height="34" viewBox="0 0 72 34">
          <rect x="4" y="12" width="58" height="16" rx="3" fill="#c7c2b8" />
          <rect x="16" y="4" width="30" height="12" rx="2" fill="#a39d90" />
          <circle cx="18" cy="28" r="5" fill="#0c0e10" />
          <circle cx="52" cy="28" r="5" fill="#0c0e10" />
        </svg>
      </div>
    </>
  );
}

