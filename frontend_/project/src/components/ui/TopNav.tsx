import React, { useState, useEffect } from "react";
import { ShieldCheck, Search, MapPin, Clock, ArrowRight } from "lucide-react";
import { StatusDot, Label, Panel } from "@/components/ui/Primitives";
import clsx from "clsx";
import { useAppStore } from "@/store/appStore";
import { getCameraById } from "@/data/cameras";
import type { VehicleEvent } from "@/types";

export type TabKey = "overview" | "analytics";

const TABS: { key: TabKey; label: string }[] = [
  { key: "overview", label: "DASHBOARD" },
  { key: "analytics", label: "ANALYTICS" },
];

export function TopNav({
  active,
  onChange,
  onOpenPrivacy,
}: {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  onOpenPrivacy: () => void;
}) {
  const { events, setSearch } = useAppStore();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  const handleSearch = (q: string) => {
    setQuery(q);
    if (q.trim().length >= 2) {
      const results = events.filter(
        (e) => e.plateNumber.toUpperCase().includes(q.trim().toUpperCase())
      );
      setSearch(q, results);
    } else {
      setSearch(q, []);
    }
  };

  // Compute travel time for matched plates
  const getTravelTime = (plate: string): string | null => {
    const plateEvents = events.filter((e) => e.plateNumber === plate);
    if (plateEvents.length < 2) return null;
    const sorted = [...plateEvents].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    const first = sorted[0].timestamp;
    const last = sorted[sorted.length - 1].timestamp;
    const [h1, m1] = first.split(":").map(Number);
    const [h2, m2] = last.split(":").map(Number);
    const diff = (h2 * 60 + m2) - (h1 * 60 + m1);
    return diff > 0 ? `${diff}m` : "<1m";
  };  return (
    <div className="flex items-center justify-between px-4.5 py-2.5 border-b border-border">
      <div className="flex items-center gap-5">
        <div className="flex flex-col">
          <span className="font-mono text-sm tracking-[0.18em] text-amber">CITY INTELLIGENCE</span>
          <span className="font-mono text-[10px] tracking-wide text-dim">MULTI-CAMERA ANPR &amp; TRAFFIC INTELLIGENCE</span>
        </div>
        <div className="flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => onChange(tab.key)}
              className={clsx(
                "font-mono text-[11px] px-3 py-1.5 rounded border border-transparent transition-all",
                active === tab.key
                  ? "bg-amber text-[#171006] border-amber/40"
                  : "text-muted hover:text-ink hover:border-borderLight"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* AI SYSTEM ACTIVE */}
        <div className="flex items-center gap-1.5">
          <StatusDot tone="green" pulsing />
          <span className="font-mono text-[10.5px] text-green tracking-wide">AI SYSTEM ACTIVE</span>
        </div>

        {/* Plate Search */}
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search vehicle plate..."
            className="font-mono text-[11px] bg-panel border border-border rounded pl-7 pr-2 py-1.5 w-44 focus:outline-none focus:border-amber text-ink placeholder:text-dim placeholder:tracking-normal"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            onFocus={() => setExpanded(true)}
            onBlur={() => setTimeout(() => setExpanded(false), 250)}
          />
          {expanded && query.length >= 2 && events.length > 0 && (
            <Panel className="absolute right-0 top-full mt-1 w-72 p-2.5 z-50 shadow-lg shadow-black/40">
              {events.length === 0 ? (
                <div className="py-2 text-center">
                  <Label tone="muted">NO EVENTS YET</Label>
                </div>
              ) : query.trim().length < 2 ? (
                <div className="py-2 text-center">
                  <Label tone="muted">Enter 2+ characters to search</Label>
                </div>
              ) : (
                <>
                  <div className="px-2 py-1.5 border-b border-border mb-1.5 flex items-center justify-between">
                    <Label tone="muted">SEARCH RESULTS</Label>
                    <Label tone="muted">{events.length} total events</Label>
                  </div>
                  {events
                    .filter((e) => e.plateNumber.toUpperCase().includes(query.trim().toUpperCase()))
                    .slice(0, 10)
                    .map((e) => {
                      const travel = getTravelTime(e.plateNumber);
                      const cameras = [...new Set(events.filter((ev) => ev.plateNumber === e.plateNumber).map((ev) => ev.cameraId))];
                      const cameraLabels = cameras.map((c) => {
                        const cam = getCameraById(c);
                        return cam ? `${c} · ${cam.label.split(" — ")[0]}` : c;
                      });
                      return (
                        <div key={e.id} className="py-2 border-b border-border last:border-0 hover:bg-panelRaised transition-colors">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm text-ink tracking-wider">{e.plateNumber}</span>
                              {travel && (
                                <span className="text-green font-mono text-[10px] bg-green/10 px-1.5 py-0.5 rounded border border-green/20">
                                  {travel} travel
                                </span>
                              )}
                            </div>
                          </div>
                          {cameraLabels.length >= 2 && (
                            <div className="flex items-center gap-2 text-ink font-mono text-[10.5px] mt-0.5">
                              <span className="text-amber">{cameraLabels[0]}</span>
                              <ArrowRight size={11} className="text-muted" />
                              <span className="text-amber">{cameraLabels[1]}</span>
                              <span className="text-dim ml-1">·</span>
                              <span className="text-muted">{e.timestamp}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  {events.filter((e) => e.plateNumber.toUpperCase().includes(query.trim().toUpperCase())).length === 0 && (
                    <div className="py-2 text-center">
                      <Label tone="muted">NO MATCHES</Label>
                    </div>
                  )}
                </>
              )}
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

