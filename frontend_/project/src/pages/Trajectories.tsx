import React, { useState } from "react";
import { Search, ChevronRight } from "lucide-react";
import { DEMO_TRAJECTORIES } from "@/data/trajectories";
import { CityMap } from "@/components/map/CityMap";
import { TrajectorySummary, TrajectoryTimeline } from "@/components/trajectory/TrajectoryTimeline";
import { Panel, Label } from "@/components/ui/Primitives";

export function TrajectoriesPage() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("DEMO-VEHICLE-02");

  const allPlates = Object.keys(DEMO_TRAJECTORIES);
  const matches = allPlates.filter((p) => p.toLowerCase().includes(query.toLowerCase()));
  const trajectory = DEMO_TRAJECTORIES[selected];

  return (
    <div className="grid grid-cols-[280px_1fr] gap-3.5">
      <Panel className="p-3">
        <div className="flex items-center gap-2 border border-border rounded px-2 py-1.5 mb-3">
          <Search size={13} className="text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search vehicle / plate"
            className="bg-transparent border-none outline-none text-ink font-mono text-xs w-full placeholder:text-dim"
          />
        </div>
        {matches.map((plate) => (
          <div
            key={plate}
            onClick={() => setSelected(plate)}
            className={`px-2 py-2 rounded cursor-pointer mb-1 font-mono text-xs flex justify-between ${
              selected === plate ? "bg-amber/10 text-amber" : "text-ink hover:bg-panelRaised"
            }`}
          >
            <span>{plate}</span>
            <ChevronRight size={13} />
          </div>
        ))}
        {matches.length === 0 && <Label>NO MATCHING PLATE</Label>}
      </Panel>

      {trajectory ? (
        <div className="flex flex-col gap-3.5">
          <TrajectorySummary trajectory={trajectory} />
          <TrajectoryTimeline trajectory={trajectory} />
          <CityMap activeCameraIds={trajectory.points.map((p) => p.cameraId)} />
        </div>
      ) : (
        <Panel className="p-5">
          <Label>SELECT A PLATE TO VIEW ITS TRAJECTORY</Label>
        </Panel>
      )}
    </div>
  );
}

