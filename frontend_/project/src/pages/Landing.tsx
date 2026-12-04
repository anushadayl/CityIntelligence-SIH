import React from "react";
import { Button } from "@/components/ui/Primitives";

export function Landing({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="min-h-[640px] flex flex-col items-center justify-center gap-6 text-center">
      <div>
        <div className="font-mono text-xs tracking-[0.2em] text-amber mb-4">CITY INTELLIGENCE</div>
        <div className="text-3xl font-medium leading-tight max-w-[480px]">
          Multi-camera vehicle
          <br />
          trajectory engine
        </div>
        <div className="font-mono text-xs text-muted mt-3.5">AI-powered ANPR and urban traffic intelligence</div>
      </div>
      <Button onClick={onEnter} className="px-5.5 py-2.5 text-xs">
        ENTER SYSTEM
      </Button>
      <div className="font-mono text-[10px] text-dim leading-loose">
        SIH26127
        <br />
        BHARAT ELECTRONICS LIMITED
        <br />
        PROTOTYPE / DEMONSTRATION
      </div>
    </div>
  );
}

