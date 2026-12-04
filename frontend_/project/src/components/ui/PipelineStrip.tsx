import React from "react";
import clsx from "clsx";

const STAGES = [
  { key: "DETECT", at: 1 },
  { key: "READ", at: 3 },
  { key: "MATCH", at: 4 },
  { key: "TRACK", at: 6 },
];

/** Shows DETECT → READ → MATCH → TRACK, lighting up as the pipeline advances. */
export function PipelineStrip({ activeIndex }: { activeIndex: number }) {
  return (
    <div className="flex items-center font-mono text-[10.5px]">
      {STAGES.map((s, i) => (
        <React.Fragment key={s.key}>
          <span className={clsx("transition-colors duration-500", i <= activeIndex ? "text-amber" : "text-dim")}>
            {s.key}
          </span>
          {i < STAGES.length - 1 && <span className="text-dim mx-1.5">→</span>}
        </React.Fragment>
      ))}
    </div>
  );
}

