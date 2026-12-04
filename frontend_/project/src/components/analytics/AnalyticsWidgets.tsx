import React from "react";
import {
  Car,
  Target,
  Clock,
  AlertTriangle,
  MapPin,
} from "lucide-react";
import type { CongestionReading } from "@/types";
import { Label } from "@/components/ui/Primitives";

const LEVEL_STYLE: Record<CongestionReading["level"], { color: string; bg: string; border: string }> = {
  HIGH: { color: "text-red", bg: "bg-red/10", border: "border-red/20" },
  MODERATE: { color: "text-amber", bg: "bg-amber/10", border: "border-amber/20" },
  LOW: { color: "text-green", bg: "bg-green/10", border: "border-green/20" },
};

const ICON_MAP: Record<string, React.ElementType> = {
  car: Car,
  target: Target,
  clock: Clock,
  alert: AlertTriangle,
  map: MapPin,
};

export function MetricCard({
  label,
  value,
  icon,
  highlight,
}: {
  label: string;
  value: string;
  icon?: string;
  highlight?: boolean;
}) {
  const Icon = ICON_MAP[icon ?? ""] ?? MapPin;

  return (
    <div className={`bg-panel border rounded p-4 transition-all duration-500 ${highlight ? "border-amber/40 shadow-lg shadow-amber/5" : "border-border"}`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon size={13} className={highlight ? "text-amber" : "text-muted"} />
        <Label tone={highlight ? "amber" : "muted"}>{label}</Label>
      </div>
      <div className={`font-mono text-3xl font-bold tracking-wider transition-all duration-500 ${highlight ? "text-amber" : "text-ink"}`}>
        {value}
      </div>
    </div>
  );
}

