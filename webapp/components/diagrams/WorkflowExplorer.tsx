"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Info, Play, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TOOLS } from "@/data/tools";
import { WORKFLOWS } from "@/data/workflows";
import { useHash } from "@/hooks/useHash";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { CopyButton } from "@/components/ui/CopyButton";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { WorkflowDiagram, type RunPhase } from "./WorkflowDiagram";

const IDLE: RunPhase = { step: -1, result: null, remediation: 0 };

export function WorkflowExplorer() {
  const [hash, setHash] = useHash();
  const wf = WORKFLOWS.find((w) => w.slug === hash) ?? WORKFLOWS[0];
  const tool = TOOLS.find((t) => t.slug === wf.slug);
  const [variationIdx, setVariationIdx] = useState(0);
  const [phase, setPhase] = useState<RunPhase>(IDLE);
  const [selectedStep, setSelectedStep] = useState<string | null>(null);
  const [showOutput, setShowOutput] = useState(false);
  const timers = useRef<number[]>([]);
  const variation = wf.variations[Math.min(variationIdx, wf.variations.length - 1)];

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function clearTimers() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }

  function selectWorkflow(slug: string) {
    clearTimers();
    setHash(slug);
    setVariationIdx(0);
    setPhase(IDLE);
    setSelectedStep(null);
    setShowOutput(false);
  }

  function run() {
    clearTimers();
    setShowOutput(false);
    setPhase({ step: 0, result: null, remediation: 0 });
    const n = wf.steps.length;
    const STEP = 550;
    for (let i = 1; i < n; i++) timers.current.push(window.setTimeout(() => setPhase({ step: i, result: null, remediation: 0 }), i * STEP));
    timers.current.push(
      window.setTimeout(() => {
        setPhase({ step: n - 1, result: variation.outcome, remediation: 0 });
        setShowOutput(true);
      }, n * STEP),
    );
    if (variation.outcome === "fail") {
      for (let r = 1; r <= wf.remediation.length; r++) {
        timers.current.push(window.setTimeout(() => setPhase({ step: n - 1, result: "fail", remediation: r }), n * STEP + r * 450));
      }
    }
  }

  const step = wf.steps.find((s) => s.id === selectedStep);

  return (
    <div className="space-y-5">
      {/* tool selector */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Choose a tool workflow">
        {WORKFLOWS.map((w) => {
          const t = TOOLS.find((x) => x.slug === w.slug);
          return (
            <button
              key={w.slug}
              role="tab"
              aria-selected={w.slug === wf.slug}
              type="button"
              onClick={() => selectWorkflow(w.slug)}
              className={cn("rounded-lg border px-3 py-1.5 text-[13px] transition", w.slug === wf.slug ? "border-plan/60 bg-plan/10 text-ink" : "border-line bg-panel/60 text-ink-2 hover:border-line-strong hover:text-ink")}
            >
              {t?.name ?? w.slug}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={wf.slug} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="rounded-2xl border border-line bg-panel/70">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <h2 className="text-lg font-semibold text-ink">{wf.title}</h2>
              <p className="mt-0.5 text-sm text-ink-2">{wf.summary}</p>
            </div>
            {tool && (
              <Link href={`/tools/${tool.slug}`} className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs text-ink-2 hover:border-plan/50 hover:text-ink">
                {tool.name} deep-dive <ArrowUpRight className="size-3.5" />
              </Link>
            )}
          </div>

          <div className="space-y-5 p-5">
            <WorkflowDiagram wf={wf} phase={phase} selectedStep={selectedStep} onSelectStep={(id) => setSelectedStep((s) => (s === id ? null : id))} />

            <AnimatePresence>
              {step && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="flex items-start gap-2 rounded-lg border border-plan/30 bg-plan/[0.06] px-3 py-2.5 text-sm text-ink-2">
                    <Info className="mt-0.5 size-4 shrink-0 text-plan" />
                    <p>
                      <span className="font-semibold text-ink">{step.label}: </span>
                      {step.detail}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <div className="space-y-3">
                <div className="text-xs font-semibold tracking-wider text-ink-3 uppercase">Command variations</div>
                <ul className="space-y-2">
                  {wf.variations.map((v, i) => (
                    <li key={v.label}>
                      <button
                        type="button"
                        onClick={() => {
                          clearTimers();
                          setVariationIdx(i);
                          setPhase(IDLE);
                          setShowOutput(false);
                        }}
                        className={cn("w-full rounded-lg border px-3 py-2.5 text-left transition", i === variationIdx ? "border-plan/50 bg-plan/[0.07]" : "border-line bg-bg/40 hover:border-line-strong")}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium text-ink">{v.label}</span>
                          <Badge tone={v.outcome === "pass" ? "good" : v.outcome === "warn" ? "warn" : "critical"} className="ml-auto">
                            expected: {v.outcome}
                          </Badge>
                        </div>
                        <div className="mt-1 truncate font-mono text-[11.5px] text-ink-3" title={v.command}>
                          $ {v.command}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2">
                  <button type="button" onClick={run} className="inline-flex items-center gap-1.5 rounded-lg bg-plan px-3.5 py-2 text-sm font-semibold text-bg transition hover:brightness-110">
                    <Play className="size-4" /> Run workflow
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearTimers();
                      setPhase(IDLE);
                      setShowOutput(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm text-ink-2 hover:text-ink"
                  >
                    <RotateCcw className="size-4" /> Reset
                  </button>
                </div>
              </div>

              <div className="min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wider text-ink-3 uppercase">Output</span>
                  <div className="flex items-center gap-2">
                    <SourceBadge kind="sim" />
                    <CopyButton text={variation.command} label="Copy command" />
                  </div>
                </div>
                <div className="overflow-hidden rounded-lg border border-line bg-[#070a10]">
                  <div className="border-b border-line px-3 py-2 font-mono text-[12px] text-deploy">$ {variation.command}</div>
                  <div className="min-h-[150px]">
                    {showOutput ? (
                      variation.output ? (
                        <CodeBlock code={variation.output} lang="console" showLineNumbers={false} copy={false} className="rounded-none border-0" maxHeight="16rem" />
                      ) : (
                        <p className="px-3 py-3 font-mono text-[12px] text-ink-3">(no output – exit code 0)</p>
                      )
                    ) : (
                      <p className="px-3 py-3 font-mono text-[12px] text-ink-3">{phase.step >= 0 ? "running…" : "Press “Run workflow” to execute this variation."}</p>
                    )}
                  </div>
                </div>
                <p className="text-[12.5px] leading-relaxed text-ink-2">
                  <span className="font-semibold text-ink">Note: </span>
                  {variation.note}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
