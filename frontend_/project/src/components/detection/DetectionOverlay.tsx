import React from "react";
import type { BoundingBox } from "@/types";
import { ArrowRight } from "lucide-react";

/**
 * Renders vehicle + plate bounding boxes over a video or simulated
 * feed. Coordinates in `box` are normalized (0-1).
 */
export function VehicleBox({
  box,
  label,
  confidence,
  visible,
}: {
  box: BoundingBox;
  label: string;
  confidence: number;
  visible: boolean;
}) {
  if (!visible) return null;
  return (
    <div
      className="absolute border-2 border-green/80 rounded pointer-events-none"
      style={{
        left: `${box.x * 100}%`,
        top: `${box.y * 100}%`,
        width: `${box.width * 100}%`,
        height: `${box.height * 100}%`,
      }}
    >
      <div className="absolute -top-7 left-0 font-mono text-[10px] text-green bg-black/75 px-1.5 py-0.5 rounded whitespace-nowrap">
        <span className="font-bold">{label.toUpperCase()}</span>
        <span className="text-muted ml-1">{confidence.toFixed(0)}%</span>
      </div>
    </div>
  );
}

export function PlateBox({
  box,
  plateNumber,
  confidence,
  resolved,
  visible,
  plateCropUrl,
  cameraId,
  timestamp,
}: {
  box: BoundingBox;
  plateNumber: string;
  confidence: number;
  resolved: boolean;
  visible: boolean;
  plateCropUrl?: string;
  cameraId?: string;
  timestamp?: string;
}) {
  if (!visible) return null;
  return (
    <div
      className="absolute border-2 border-amber/90 rounded pointer-events-none"
      style={{
        left: `${box.x * 100}%`,
        top: `${box.y * 100}%`,
        width: `${box.width * 100}%`,
        height: `${box.height * 100}%`,
      }}
    >
      {/* Plate number label — prominent */}
      <div className="absolute -top-7.5 left-0 flex items-center gap-2">
        <span className="font-mono text-[13px] text-amber bg-black/85 px-2 py-0.5 rounded border border-amber/30 whitespace-nowrap tracking-wider">
          <span className="font-bold">{plateNumber}</span>
          <span className="text-muted ml-1">{confidence.toFixed(0)}%</span>
        </span>
        <span className="font-mono text-[9px] text-green bg-green/15 px-1 py-0.5 rounded border border-green/20">
          PLATE DETECTED
        </span>
      </div>

      {/* Plate crop thumbnail — visible on right side */}
      {plateCropUrl && (
        <div className="absolute -right-14 top-1/2 -translate-y-1/2 hidden md:block">
          <div className="relative">
            <img
              src={plateCropUrl}
              alt={plateNumber}
              className="w-16 h-10 object-cover border-2 border-amber/40 rounded"
            />
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 font-mono text-[8px] text-muted bg-black/85 px-1.5 py-0.5 rounded whitespace-nowrap">
              {cameraId} · {timestamp}
            </div>
          </div>
        </div>
      )}

      {/* Small plate icon indicator */}
      <div className="absolute bottom-0 right-0 w-3 h-3 bg-amber rounded-full border-2 border-black" />
    </div>
  );
}

