import React from "react";
import clsx from "clsx";

export function Panel({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx("bg-panel border border-border rounded", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

type Tone = "muted" | "amber" | "green" | "red" | "text";

const toneClass: Record<Tone, string> = {
  muted: "text-muted",
  amber: "text-amber",
  green: "text-green",
  red: "text-red",
  text: "text-ink",
};

export function Label({
  children,
  tone = "muted",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span className={clsx("font-mono text-[10.5px] tracking-wide", toneClass[tone], className)}>
      {children}
    </span>
  );
}

export function StatusDot({ tone = "green", pulsing = false }: { tone?: Tone; pulsing?: boolean }) {
  const dotColor =
    tone === "green" ? "bg-green" : tone === "amber" ? "bg-amber" : tone === "red" ? "bg-red" : "bg-dim";
  return (
    <span className="relative inline-flex w-[7px] h-[7px]">
      <span className={clsx("w-[7px] h-[7px] rounded-full block", dotColor)} />
      {pulsing && <span className={clsx("absolute inset-0 rounded-full opacity-60 dot-pulse", dotColor)} />}
    </span>
  );
}

export function ConfidenceBar({ value }: { value: number }) {
  const color = value >= 90 ? "bg-green" : value >= 75 ? "bg-amber" : "bg-red";
  return (
    <div className="w-16 h-[3px] bg-border rounded-sm overflow-hidden">
      <div className={clsx("h-full rounded-sm transition-all duration-500", color)} style={{ width: `${value}%` }} />
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) {
  return (
    <button
      className={clsx(
        "font-mono text-[11px] tracking-wide rounded px-3 py-1.5 flex items-center gap-1.5 transition-colors",
        variant === "primary"
          ? "bg-amber text-[#171006] disabled:bg-panelRaised disabled:text-dim"
          : "bg-transparent border border-border text-muted hover:border-borderLight",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

