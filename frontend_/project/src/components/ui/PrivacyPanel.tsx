import React from "react";
import { ShieldCheck, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Label } from "@/components/ui/Primitives";

const ITEMS = [
  "Plate-level data is access controlled by role and purpose of use.",
  "All queries and exports are written to an immutable audit log.",
  "Retention windows are configurable per deployment policy.",
  "Data in transit between cameras and the processing layer is encrypted.",
  "Intended for deployment on authorized government infrastructure only.",
];

export function PrivacyPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            className="relative w-[440px] bg-panel border border-border rounded p-5.5"
          >
            <div className="flex justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-amber" />
                <Label tone="amber">SYSTEM &amp; PRIVACY</Label>
              </div>
              <X size={16} className="text-muted cursor-pointer" onClick={onClose} />
            </div>
            <ul className="list-disc pl-4.5 flex flex-col gap-2">
              {ITEMS.map((item) => (
                <li key={item} className="text-xs text-muted leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

