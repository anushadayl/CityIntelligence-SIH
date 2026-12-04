import React from "react";
import type { VehicleEvent } from "@/types";
import { Label } from "@/components/ui/Primitives";
import clsx from "clsx";

function statusColor(status: VehicleEvent["status"]) {
  return status === "CONFIRMED" ? "text-green" : status === "LOW CONFIDENCE" ? "text-amber" : "text-red";
}

export function EventRow({
  event,
  onInspect,
  isNew,
}: {
  event: VehicleEvent;
  onInspect: (event: VehicleEvent) => void;
  isNew?: boolean;
}) {
  return (
    <div
      onClick={() => onInspect(event)}
      className={clsx(
        "grid grid-cols-[70px_60px_1fr_80px] items-center px-2.5 py-1.5 border-b border-border cursor-pointer font-mono text-[11px] hover:bg-panelRaised transition-colors",
        isNew && "row-enter"
      )}
    >
      <span className="text-muted">{event.timestamp}</span>
      <span className="text-ink">{event.cameraId}</span>
      <span className="text-ink tracking-wider">{event.plateNumber}</span>
      <span className={clsx("text-right", statusColor(event.status))}>{event.status}</span>
    </div>
  );
}

export function EventStream({
  events,
  onInspect,
  newEventIds = [],
}: {
  events: VehicleEvent[];
  onInspect: (event: VehicleEvent) => void;
  newEventIds?: string[];
}) {
  return (
    <div className="bg-panel border border-border rounded">
      <div className="px-2.5 py-2 border-b border-border flex justify-between items-center">
        <Label tone="muted">EVENT STREAM</Label>
        <Label tone="muted">{events.length} events</Label>
      </div>
      <div className="max-h-[180px] overflow-y-auto">
        {events.length === 0 ? (
          <div className="px-2.5 py-5 text-center">
            <Label tone="muted">RUN DEMO REPLAY TO SEE EVENTS</Label>
          </div>
        ) : (
          events.map((event) => (
            <EventRow key={event.id} event={event} onInspect={onInspect} isNew={newEventIds.includes(event.id)} />
          ))
        )}
      </div>
    </div>
  );
}

