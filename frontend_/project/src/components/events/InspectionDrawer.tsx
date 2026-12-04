import React from "react";
import { X, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { VehicleEvent } from "@/types";
import { Label, ConfidenceBar } from "@/components/ui/Primitives";

export function InspectionDrawer({ event, onClose }: { event: VehicleEvent | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {event && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: 340 }}
            animate={{ x: 0 }}
            exit={{ x: 340 }}
            transition={{ type: "tween", duration: 0.25 }}
            className="relative w-[340px] h-full bg-panelRaised border-l border-border p-5 overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-4">
              <Label tone="amber">DETECTION INSPECTOR</Label>
              <X size={16} className="text-muted cursor-pointer" onClick={onClose} />
            </div>

            <Label>PLATE CROP</Label>
            <div className="w-full h-[100px] bg-[#1b1d1f] border border-border rounded flex items-center justify-center my-2 mb-4">
              <div className="bg-[#EEE9DD] text-black font-mono font-bold text-lg px-3.5 py-1.5 rounded tracking-wide">
                {event.plateNumber}
              </div>
            </div>

            {[
              ["OCR RESULT", event.plateNumber],
              ["VEHICLE TYPE", event.vehicleType],
              ["CAMERA", event.cameraId],
              ["TIMESTAMP", event.timestamp],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between py-2 border-b border-border">
                <Label>{k}</Label>
                <span className="font-mono text-xs text-ink">{v}</span>
              </div>
            ))}

            <div className="flex justify-between items-center py-2.5">
              <Label>CONFIDENCE</Label>
              <div className="flex items-center gap-2">
                <ConfidenceBar value={event.plateConfidence} />
                <span className="font-mono text-xs text-ink">{event.plateConfidence.toFixed(1)}%</span>
              </div>
            </div>

            {event.status === "LOW CONFIDENCE" && (
              <div className="mt-3.5 p-2.5 bg-amber/10 border border-amber/30 rounded flex gap-2">
                <AlertTriangle size={14} className="text-amber flex-shrink-0 mt-0.5" />
                <span className="text-[11.5px] text-muted leading-relaxed">
                  OCR confidence fell below the 85% threshold. Manual verification is recommended before this
                  plate is used for enforcement action.
                </span>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

