import React, { useState, useEffect, useRef } from "react";
import { Camera as CameraIcon } from "lucide-react";
import { CAMERAS } from "@/data/cameras";
import { CameraFeed } from "@/components/camera/CameraFeed";
import { Panel, Label, StatusDot } from "@/components/ui/Primitives";
import type { Camera } from "@/types";

// Illustrative activity counts for the grid; in LIVE AI MODE these
// should come from an aggregation endpoint keyed by cameraId.
const ACTIVITY: Record<string, { vehicles: number; plates: number }> = {
  "CAM-01": { vehicles: 842, plates: 611 },
  "CAM-02": { vehicles: 613, plates: 447 },
  "CAM-03": { vehicles: 528, plates: 402 },
  "CAM-04": { vehicles: 1284, plates: 941 },
  "CAM-05": { vehicles: 471, plates: 355 },
  "CAM-06": { vehicles: 902, plates: 688 },
};

function CameraThumbnail({ camera }: { camera: Camera }): JSX.Element {
  const srcs = camera.videoSrc ? [camera.videoSrc] : camera.videoSrcs;
  const [current, setCurrent] = useState<string | null>(srcs?.[0] ?? null);
  const idxRef = useRef<number>(1);

  useEffect(() => {
    if (!srcs || srcs.length <= 1) return;
    const t = setInterval(() => {
      idxRef.current = (idxRef.current + 1) % srcs.length;
      setCurrent(srcs[idxRef.current]);
    }, 3000);
    return () => clearInterval(t);
  }, [srcs?.length]);

  return (
    <div className="w-full aspect-[16/10] bg-[#17191b] border border-border rounded overflow-hidden">
      {current ? (
        <img
          key={current}
          className="w-full h-full object-cover"
          src={current}
          alt={camera.id}
          onError={() => {
            const next = (idxRef.current + 1) % srcs!.length;
            idxRef.current = next;
            setCurrent(srcs![next]);
          }}
        />
      ) : (
        <div className="flex items-center justify-center">
          <CameraIcon size={20} className="text-dim" />
        </div>
      )}
    </div>
  );
}

export function CamerasPage() {
  const [selected, setSelected] = useState<Camera | null>(null);

  return (
    <>
      <div className="grid grid-cols-3 gap-3.5">
        {CAMERAS.map((cam) => {
          const activity = ACTIVITY[cam.id] ?? { vehicles: 0, plates: 0 };
          return (
            <Panel key={cam.id} className="p-3 cursor-pointer hover:border-borderLight" onClick={() => setSelected(cam)}>
              <div className="flex justify-between mb-2">
                <div>
                  <div className="font-mono text-[13px] text-ink">{cam.id}</div>
                  <div className="font-mono text-[9.5px] text-muted mt-0.5">{cam.label}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusDot tone={cam.status === "ONLINE" ? "green" : "red"} />
                  <Label tone={cam.status === "ONLINE" ? "green" : "red"}>{cam.status}</Label>
                </div>
              </div>
              <CameraThumbnail camera={cam} />
              <div className="flex justify-between font-mono text-[10.5px] text-muted">
                <span>VEHICLES · {activity.vehicles}</span>
                <span>PLATES · {activity.plates}</span>
              </div>
            </Panel>
          );
        })}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSelected(null)} />
          <div className="relative w-[640px] bg-panel border border-border rounded p-4">
            <div className="flex justify-between mb-3">
              <Label tone="amber">{selected.id} · {selected.label}</Label>
              <button className="font-mono text-xs text-muted" onClick={() => setSelected(null)}>
                CLOSE
              </button>
            </div>
            <CameraFeed camera={selected} />
          </div>
        </div>
      )}
    </>
  );
}

