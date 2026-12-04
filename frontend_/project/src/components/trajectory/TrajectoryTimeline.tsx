import React from "react";
import type { Trajectory } from "@/types";
import { Label } from "@/components/ui/Primitives";

export function TrajectoryTimeline({ trajectory }: { trajectory: Trajectory }) {
  return (
    <div className="bg-panel border border-border rounded p-4">
      <Label tone="amber">ROUTE TIMELINE</Label>
      <div className="mt-3.5">
        {trajectory.points.map((point, i) => (
          <div key={point.cameraId + point.timestamp}>
            <div className="flex items-center gap-2.5">
              <div className="w-2 h-2 rounded-full bg-amber" />
              <span className="font-mono text-[13px] text-ink">{point.cameraId}</span>
              <span className="font-mono text-[11px] text-muted">{point.timestamp}</span>
            </div>
            {i < trajectory.points.length - 1 && (
              <div className="ml-[3.5px] pl-2.5 border-l-[1.5px] border-dashed border-border h-[30px] flex items-center">
                <span className="font-mono text-[10.5px] text-dim">
                  {trajectory.points[i + 1].distanceFromPreviousKm} km
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrajectorySummary({ trajectory }: { trajectory: Trajectory }) {
  const totalKm = trajectory.points.reduce((sum, p) => sum + (p.distanceFromPreviousKm ?? 0), 0);
  return (
    <div className="bg-panel border border-border rounded p-4">
      <div className="font-mono text-[15px] text-ink mb-2.5">{trajectory.plateNumber}</div>
      <div className="grid grid-cols-4 gap-2.5">
        {[
          ["TYPE", trajectory.vehicleType],
          ["FIRST SEEN", trajectory.firstSeen],
          ["LAST SEEN", trajectory.lastSeen],
          ["CAMERAS VISITED", String(trajectory.points.length)],
        ].map(([k, v]) => (
          <div key={k}>
            <Label>{k}</Label>
            <div className="font-mono text-[13px] text-ink mt-0.5">{v}</div>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <Label>ESTIMATED ROUTE · {totalKm.toFixed(1)} KM</Label>
      </div>
    </div>
  );
}

