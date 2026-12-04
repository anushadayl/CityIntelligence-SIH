import React from "react";
import { CAMERAS, getCameraById } from "@/data/cameras";

/**
 * City map panel.
 *
 * Ships as a custom, stylised SVG map so the control-room aesthetic
 * doesn't depend on an external tile provider or network access
 * during a live demo. `src/data/cameras.ts` already carries real
 * latitude/longitude for each camera — to switch to a live basemap,
 * swap this component's body for `react-leaflet` (already listed in
 * package.json) using those coordinates and drop in a tile layer of
 * your choice.
 */
export function CityMap({
  activeCameraIds = [],
  trajectory,
}: {
  activeCameraIds?: string[];
  /** 0 = hidden, 1 = fully drawn. Animate this from a parent for the reveal effect. */
  trajectory?: { fromCameraId: string; toCameraId: string; progress: number } | null;
}) {
  const from = trajectory ? CAMERAS.find((c) => c.id === trajectory.fromCameraId) : null;
  const to = trajectory ? CAMERAS.find((c) => c.id === trajectory.toCameraId) : null;

  return (
    <div className="relative w-full aspect-video bg-[#121416] border border-border rounded overflow-hidden">
      <svg width="100%" height="100%" viewBox="0 0 560 400" preserveAspectRatio="xMidYMid slice">
        {/* Subtle grid streets */}
        {Array.from({ length: 15 }).map((_, i) => (
          <line key={`v${i}`} x1={i * 40} y1={0} x2={i * 40} y2={400} stroke="#26292D" strokeWidth={0.5} />
        ))}
        {Array.from({ length: 11 }).map((_, i) => (
          <line key={`h${i}`} x1={0} y1={i * 40} x2={560} y2={i * 40} stroke="#26292D" strokeWidth={0.5} />
        ))}

        {/* Trajectory — drawn when both cameras active */}
        {trajectory && from && to && trajectory.progress > 0 && (
          <>
            {/* Glow */}
            <line
              x1={from.mapX}
              y1={from.mapY}
              x2={to.mapX}
              y2={to.mapY}
              stroke="#E8933D"
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={800}
              strokeDashoffset={800 - 800 * trajectory.progress}
              opacity={0.18}
              style={{ transition: "stroke-dashoffset 1.8s ease-out" }}
            />
            {/* Route line */}
            <line
              x1={from.mapX}
              y1={from.mapY}
              x2={to.mapX}
              y2={to.mapY}
              stroke="#E8933D"
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray={800}
              strokeDashoffset={800 - 800 * trajectory.progress}
              style={{ transition: "stroke-dashoffset 1.8s ease-out" }}
            />
            {/* Moving dot along the route */}
            <circle
              cx={from.mapX + (to.mapX - from.mapX) * trajectory.progress}
              cy={from.mapY + (to.mapY - from.mapY) * trajectory.progress}
              r={4}
              fill="#E8933D"
              className="animate-pulse"
            />
          </>
        )}

        {/* Camera markers */}
        {CAMERAS.map((cam) => {
          const active = activeCameraIds.includes(cam.id);
          const isFrom = trajectory?.fromCameraId === cam.id;
          const isTo = trajectory?.toCameraId === cam.id;
          const isTrajectory = isFrom || isTo;
          return (
            <g key={cam.id}>
              {/* Camera point — larger when active */}
              <circle
                cx={cam.mapX}
                cy={cam.mapY}
                r={active ? 7 : 4}
                fill={active ? "#E8933D" : "#66625D"}
                stroke="#0B0C0E"
                strokeWidth={2}
              />
              {/* Pulsing ring on active/trajectory cameras */}
              {(active || isTrajectory) && (
                <circle
                  cx={cam.mapX}
                  cy={cam.mapY}
                  r={active ? 14 : 11}
                  fill="none"
                  stroke={isTrajectory ? "#E8933D" : "#E8933D"}
                  strokeWidth={1.5}
                  className="animate-pulse"
                  style={{ animationDuration: '2s' }}
                />
              )}
              {/* Label */}
              <text
                x={cam.mapX + 12}
                y={cam.mapY + 5}
                fontFamily="'IBM Plex Mono', monospace"
                fontSize={11}
                fill={active ? "#EEEAE1" : "#9A9691"}
                fontWeight={active || isTrajectory ? 600 : 400}
              >
                {cam.id}
              </text>
              {/* Junction label — only for the two protagonists */}
              {isTrajectory && (
                <text
                  x={cam.mapX + 12}
                  y={cam.mapY + 19}
                  fontFamily="'IBM Plex Mono', monospace"
                  fontSize={10}
                  fill="#E8933D"
                >
                  {isFrom ? "JUNCTION A" : "JUNCTION B"}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

