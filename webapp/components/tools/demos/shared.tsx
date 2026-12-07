"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SourceBadge } from "@/components/ui/SourceBadge";

export function DemoFrame({ title, description, children, kind = "sim" }: { title: string; description: string; children: ReactNode; kind?: "sim" | "demo" }) {
  return (
    <div className="rounded-2xl border border-line bg-panel/70">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="max-w-3xl">
          <h3 className="font-semibold text-ink">{title}</h3>
          <p className="mt-0.5 text-sm text-ink-2">{description}</p>
        </div>
        <SourceBadge kind={kind} />
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint, tone = "plan" }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode; tone?: "plan" | "security" | "deploy" }) {
  const on = tone === "security" ? "bg-security" : tone === "deploy" ? "bg-deploy" : "bg-plan";
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-bg/40 px-3 py-2 transition hover:border-line-strong">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors", checked ? on : "bg-line-strong")}
      >
        <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
      </button>
      <span className="min-w-0">
        <span className="block text-[13px] text-ink">{label}</span>
        {hint ? <span className="block text-[11.5px] text-ink-3">{hint}</span> : null}
      </span>
    </label>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string }) {
  return (
    <div className={cn("inline-flex flex-wrap gap-1 rounded-lg border border-line bg-bg/50 p-1", className)} role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn("rounded-md px-2.5 py-1 text-xs font-medium transition", o.value === value ? "bg-elevated text-ink shadow-sm" : "text-ink-3 hover:text-ink-2")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <div className="mb-1.5 text-xs font-semibold tracking-wider text-ink-3 uppercase">{children}</div>;
}

export type Sev = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export function SevBadge({ sev }: { sev: Sev | string }) {
  const s = sev.toUpperCase();
  const cls =
    s === "CRITICAL"
      ? "border-critical/60 bg-critical/15 text-[#ff8a8a]"
      : s === "HIGH"
        ? "border-serious/60 bg-serious/15 text-serious"
        : s === "MEDIUM"
          ? "border-warn/50 bg-warn/10 text-warn"
          : "border-line-strong bg-elevated text-ink-2";
  return <span className={cn("inline-flex rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold", cls)}>{s}</span>;
}

export function PassFail({ pass, labels = ["PASSED", "FAILED"] }: { pass: boolean; labels?: [string, string] }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold", pass ? "border-good/50 bg-good/10 text-[#53c556]" : "border-critical/50 bg-critical/10 text-[#ff8a8a]")}>
      {pass ? "✓" : "✗"} {pass ? labels[0] : labels[1]}
    </span>
  );
}

export function CommandLine({ command }: { command: string }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-[#070a10] px-3 py-2 font-mono text-[12px] whitespace-nowrap text-ink">
      <span className="text-deploy">$ </span>
      {command}
    </div>
  );
}
