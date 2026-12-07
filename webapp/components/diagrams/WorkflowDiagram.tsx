"use client";

import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, CircleCheck, CircleX, CornerUpLeft, Diamond, FileInput, Cog, TriangleAlert, Wrench } from "lucide-react";
import type { StepKind, WorkflowDef } from "@/data/workflows";
import { cn } from "@/lib/utils";

export type RunPhase = { step: number; result: "pass" | "fail" | "warn" | null; remediation: number };

const KIND_ICON: Record<StepKind, React.ReactNode> = {
  input: <FileInput className="size-4" />,
  process: <Cog className="size-4" />,
  decision: <Diamond className="size-4" />,
  output: <CircleCheck className="size-4" />,
};

function Connector({ active, vertical = false, tone = "plan" }: { active: boolean; vertical?: boolean; tone?: "plan" | "good" | "bad" | "warn" }) {
  const color = tone === "good" ? "var(--color-good)" : tone === "bad" ? "var(--color-critical)" : tone === "warn" ? "var(--color-warn)" : "var(--color-plan)";
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-full bg-line-strong/60", vertical ? "mx-auto h-6 w-0.5" : "h-0.5 w-full min-w-6")}>
      <motion.div
        className={cn("absolute rounded-full", vertical ? "inset-x-0 top-0" : "inset-y-0 left-0")}
        style={{ background: color }}
        initial={false}
        animate={vertical ? { height: active ? "100%" : "0%" } : { width: active ? "100%" : "0%" }}
        transition={{ duration: 0.35 }}
      />
    </div>
  );
}

export function WorkflowDiagram({ wf, phase, selectedStep, onSelectStep }: { wf: WorkflowDef; phase: RunPhase; selectedStep: string | null; onSelectStep: (id: string) => void }) {
  const n = wf.steps.length;
  const finished = phase.result !== null;
  const loopIdx = wf.steps.findIndex((s) => s.id === wf.loopTo);

  return (
    <div className="space-y-4">
      {/* Main lane */}
      <div className="flex flex-col items-stretch gap-0 md:flex-row md:items-center">
        {wf.steps.map((s, i) => {
          const reached = phase.step >= i;
          const isActive = phase.step === i && !finished;
          const isDecision = s.kind === "decision";
          const decisionTone = isDecision && finished ? (phase.result === "fail" ? "bad" : phase.result === "warn" ? "warn" : "good") : null;
          return (
            <div key={s.id} className="flex flex-col items-stretch md:flex-1 md:flex-row md:items-center">
              <motion.button
                type="button"
                onClick={() => onSelectStep(s.id)}
                animate={isActive ? { scale: [1, 1.04, 1] } : { scale: 1 }}
                transition={isActive ? { repeat: Infinity, duration: 1 } : { duration: 0.2 }}
                className={cn(
                  "relative z-10 flex min-h-[86px] w-full flex-col gap-1 rounded-xl border px-3 py-2.5 text-left transition-colors md:w-auto md:min-w-0 md:flex-1",
                  isDecision && "border-dashed",
                  selectedStep === s.id && "ring-2 ring-plan/60",
                  decisionTone === "bad"
                    ? "border-critical/60 bg-critical/10"
                    : decisionTone === "warn"
                      ? "border-warn/60 bg-warn/10"
                      : decisionTone === "good"
                        ? "border-good/60 bg-good/10"
                        : reached
                          ? "border-plan/50 bg-plan/[0.08]"
                          : "border-line bg-panel-2/60",
                )}
              >
                <div className="flex items-center gap-2">
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-md", reached ? "bg-plan/20 text-plan" : "bg-elevated text-ink-3")}>{KIND_ICON[s.kind]}</span>
                  <span className="font-mono text-[10px] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                  {isActive && <span className="ml-auto size-2 animate-ping rounded-full bg-plan" />}
                </div>
                <div className="text-[13px] leading-snug font-medium text-ink">{s.label}</div>
              </motion.button>
              {i < n - 1 && (
                <>
                  <div className="hidden px-1 md:flex md:w-10 md:items-center">
                    <Connector active={phase.step > i} />
                  </div>
                  <div className="md:hidden">
                    <Connector active={phase.step > i} vertical />
                  </div>
                </>
              )}
            </div>
          );
        })}
        {/* pass outcome */}
        <div className="hidden px-1 md:flex md:w-10 md:items-center">
          <Connector active={finished && phase.result !== "fail"} tone={phase.result === "warn" ? "warn" : "good"} />
        </div>
        <div className="md:hidden">
          <Connector active={finished && phase.result !== "fail"} vertical tone="good" />
        </div>
        <motion.div
          animate={finished && phase.result !== "fail" ? { opacity: 1 } : { opacity: 0.45 }}
          className={cn(
            "flex min-h-[86px] flex-col justify-center gap-1 rounded-xl border px-3 py-2.5 md:w-40",
            finished && phase.result === "pass" ? "border-good/60 bg-good/10" : finished && phase.result === "warn" ? "border-warn/60 bg-warn/10" : "border-line bg-panel-2/40",
          )}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            {phase.result === "warn" ? <TriangleAlert className="size-4 text-warn" /> : <CircleCheck className="size-4 text-[#53c556]" />}
            <span className={phase.result === "warn" ? "text-warn" : "text-[#53c556]"}>{phase.result === "warn" ? "Pass with warnings" : "Pass"}</span>
          </div>
          <div className="text-[12px] leading-snug text-ink-2">{wf.passLabel}</div>
        </motion.div>
      </div>

      {/* Failure lane */}
      <motion.div
        initial={false}
        animate={{ opacity: finished && phase.result === "fail" ? 1 : 0.4 }}
        className={cn("rounded-xl border border-dashed p-3", finished && phase.result === "fail" ? "border-critical/50 bg-critical/[0.04]" : "border-line")}
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2 text-sm font-medium">
            <ArrowDown className="size-4 text-ink-3 lg:hidden" />
            <CircleX className={cn("size-4", finished && phase.result === "fail" ? "text-[#ff8a8a]" : "text-ink-3")} />
            <span className={finished && phase.result === "fail" ? "text-[#ff8a8a]" : "text-ink-3"}>Fail → {wf.failLabel}</span>
          </div>
          <ArrowRight className="hidden size-4 text-ink-3 lg:block" />
          <ol className="flex flex-1 flex-wrap items-center gap-2">
            {wf.remediation.map((r, i) => {
              const lit = finished && phase.result === "fail" && phase.remediation > i;
              return (
                <li key={r} className="flex items-center gap-2">
                  <span className={cn("inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] transition-colors", lit ? "border-serious/60 bg-serious/10 text-ink" : "border-line bg-panel-2/50 text-ink-3")}>
                    <Wrench className="size-3" /> {r}
                  </span>
                  {i < wf.remediation.length - 1 && <ArrowRight className="size-3 text-ink-3" />}
                </li>
              );
            })}
          </ol>
          <div className={cn("inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px]", finished && phase.result === "fail" && phase.remediation >= wf.remediation.length ? "border-plan/60 bg-plan/10 text-plan" : "border-line text-ink-3")}>
            <CornerUpLeft className="size-3.5" /> back to “{wf.steps[loopIdx]?.label}”
          </div>
        </div>
      </motion.div>
    </div>
  );
}
