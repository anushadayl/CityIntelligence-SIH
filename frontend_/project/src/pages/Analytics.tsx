import React, { useMemo, useState, useEffect } from "react";
import { CAMERAS } from "@/data/cameras";
import { MetricCard } from "@/components/analytics/AnalyticsWidgets";
import type { CongestionReading } from "@/types";
import { useAppStore } from "@/store/appStore";

const CONGESTION: CongestionReading[] = [
  { corridor: "Ring Road North", level: "HIGH" },
  { corridor: "Outer Ring West", level: "MODERATE" },
  { corridor: "Airport Link Road", level: "MODERATE" },
  { corridor: "NH-44 South Gate", level: "LOW" },
];

export function AnalyticsPage() {
  const { events } = useAppStore();
  const [metrics, setMetrics] = useState({
    totalVehicles: 0,
    crossMatches: 0,
    avgTravel: "--",
    congestion: "LOW" as CongestionReading["level"],
  });

  // Compute metrics from actual events
  useEffect(() => {
    const totalVehicles = events.length;
    const uniquePlates = new Set(events.map((e) => e.plateNumber)).size;

    // Cross-camera matches
    const plateCameras = new Map<string, Set<string>>();
    events.forEach((e) => {
      if (!plateCameras.has(e.plateNumber)) plateCameras.set(e.plateNumber, new Set());
      plateCameras.get(e.plateNumber)!.add(e.cameraId);
    });
    const crossMatches = Array.from(plateCameras.values()).filter((c) => c.size >= 2).length;

    // Avg travel time
    let totalTravelSeconds = 0;
    let travelCount = 0;
    plateCameras.forEach((cams, plate) => {
      if (cams.size < 2) return;
      const pe = events.filter((e) => e.plateNumber === plate);
      if (pe.length < 2) return;
      const sorted = [...pe].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      const [h1, m1, s1] = sorted[0].timestamp.split(":").map(Number);
      const [h2, m2, s2] = sorted[sorted.length - 1].timestamp.split(":").map(Number);
      totalTravelSeconds += (h2 * 3600 + m2 * 60 + s2) - (h1 * 3600 + m1 * 60 + s1);
      travelCount++;
    });
    const avgTravel = travelCount > 0
      ? `${Math.floor(totalTravelSeconds / travelCount / 60)}m ${totalTravelSeconds % 60}s`
      : "--";

    const congestion: CongestionReading["level"] =
      totalVehicles > 10 ? "HIGH" : totalVehicles > 5 ? "MODERATE" : "LOW";

    setMetrics({ totalVehicles, crossMatches, avgTravel, congestion });
  }, [events]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 mb-1">
        <span className="font-mono text-xs tracking-[0.14em] text-amber uppercase">City Intelligence</span>
        <span className="font-mono text-[10px] text-muted">ANALYTICS · LIVE</span>
      </div>

      {/* 4 KEY METRICS */}
      <div className="grid grid-cols-4 gap-3">
        <MetricCard
          label="VEHICLES TRACKED"
          value={String(metrics.totalVehicles)}
          icon="car"
        />
        <MetricCard
          label="CROSS-CAMERA MATCHES"
          value={String(metrics.crossMatches)}
          icon="target"
          highlight={metrics.crossMatches > 0}
        />
        <MetricCard
          label="AVG TRAVEL TIME"
          value={metrics.avgTravel}
          icon="clock"
        />
        <MetricCard
          label="CONGESTION"
          value={metrics.congestion}
          icon="alert"
        />
      </div>

      {/* CAMERA ACTIVITY — compact bar chart */}
      <div className="bg-panel border border-border rounded p-3.5">
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-[10.5px] tracking-wide text-amber uppercase">Camera Activity</span>
          <span className="font-mono text-[10px] text-muted">vehicles per camera</span>
        </div>
        <div className="flex items-end gap-2 h-20">
          {CAMERAS.map((cam) => {
            const count = events.filter((e) => e.cameraId === cam.id).length;
            const max = Math.max(...CAMERAS.map((c) => events.filter((e) => e.cameraId === c.id).length), 1);
            const pct = (count / max) * 100;
            return (
              <div key={cam.id} className="flex-1 flex flex-col items-center gap-1">
                <span className="font-mono text-[9px] text-muted">{count}</span>
                <div className="w-full bg-border rounded-sm" style={{ height: '80px' }}>
                  <div
                    className="w-full bg-amber rounded-sm transition-all duration-700"
                    style={{ height: `${Math.max(pct, 5)}%` }}
                  />
                </div>
                <span className="font-mono text-[9px] text-dim">{cam.id.split("-")[1]}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

