"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Ban, CircleCheck, CircleDashed, CircleX, Loader2, Lock, Play, RotateCcw, ShieldCheck, SkipForward, Wrench } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PIPELINE, REQUIREMENT_META, SCENARIOS, type PipelineStage } from "@/data/pipeline";
import { useHash } from "@/hooks/useHash";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { Segmented, Toggle } from "@/components/tools/demos/shared";

type StageStatus = "pending" | "running" | "pass" | "fail" | "skipped" | "blocked";

const PHASE_COLOR: Record<PipelineStage["phase"], string> = {
  Source: "var(--color-ink-3)",
  "Code security": "var(--color-security)",
  "IaC quality": "var(--color-design)",
  "IaC security": "var(--color-security)",
  "Plan & policy": "var(--color-plan)",
  "Runtime security": "var(--color-serious)",
  Release: "var(--color-deploy)",
};

const COVERAGE_LABEL = { ci: "KNIGHT: CI", local: "KNIGHT: pre-commit", "ci+local": "KNIGHT: CI + pre-commit", none: "Not in KNIGHT yet" } as const;

export function PipelineSimulator() {
  const [hash, setHash] = useHash();
  const [scenario, setScenario] = useState("happy");
  const [env, setEnv] = useState<"stage" | "prod">("prod");
  const [containers, setContainers] = useState(false);
  const [k8s, setK8s] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, StageStatus>>({});
  const [result, setResult] = useState<null | { ok: boolean; stage?: string }>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const selectedId = PIPELINE.some((s) => s.id === hash) ? hash : "gitleaks";
  const selected = PIPELINE.find((s) => s.id === selectedId)!;
  const sc = SCENARIOS.find((s) => s.id === scenario)!;

  const applies = (s: PipelineStage) => {
    if (s.condition === "containers") return containers;
    if (s.condition === "kubernetes") return k8s;
    if (s.condition === "prod") return env === "prod";
    return true;
  };

  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStatuses({});
    setResult(null);
  }

  function chooseScenario(id: string) {
    reset();
    setScenario(id);
    if (id === "cve") setContainers(true);
    if (id === "rejected") setEnv("prod");
  }

  function run() {
    reset();
    const STEP = 380;
    let t = 0;
    let failed: string | undefined;
    for (const s of PIPELINE) {
      const delay = t;
      if (failed) {
        timers.current.push(window.setTimeout(() => setStatuses((p) => ({ ...p, [s.id]: "blocked" })), delay));
        continue;
      }
      if (!applies(s)) {
        timers.current.push(window.setTimeout(() => setStatuses((p) => ({ ...p, [s.id]: "skipped" })), delay));
        t += 120;
        continue;
      }
      timers.current.push(window.setTimeout(() => setStatuses((p) => ({ ...p, [s.id]: "running" })), delay));
      const fails = sc.failAt === s.id;
      timers.current.push(window.setTimeout(() => setStatuses((p) => ({ ...p, [s.id]: fails ? "fail" : "pass" })), delay + STEP));
      t += STEP + 60;
      if (fails) failed = s.id;
    }
    const failedAt = failed;
    timers.current.push(
      window.setTimeout(() => {
        setResult({ ok: !failedAt, stage: failedAt });
        if (failedAt) setHash(failedAt);
      }, t + 100),
    );
  }

  const st = (id: string): StageStatus => statuses[id] ?? "pending";
  const selStatus = st(selected.id);

  return (
    <div className="space-y-5">
      {/* controls */}
      <div className="grid gap-4 rounded-2xl border border-line bg-panel/70 p-4 lg:grid-cols-[1fr_auto]">
        <div className="space-y-3">
          <div>
            <div className="mb-1.5 text-xs font-semibold tracking-wider text-ink-3 uppercase">Scenario</div>
            <div className="flex flex-wrap gap-1.5">
              {SCENARIOS.map((s) => (
                <button key={s.id} type="button" onClick={() => chooseScenario(s.id)} title={s.description} className={cn("rounded-lg border px-3 py-1.5 text-[12.5px] transition", scenario === s.id ? (s.failAt ? "border-critical/60 bg-critical/10 text-ink" : "border-good/60 bg-good/10 text-ink") : "border-line bg-bg/40 text-ink-2 hover:text-ink")}>
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink-3">{sc.description}</p>
          </div>
          <div className="flex flex-wrap items-start gap-3">
            <div>
              <div className="mb-1.5 text-xs font-semibold tracking-wider text-ink-3 uppercase">Target environment</div>
              <Segmented value={env} onChange={(v) => { reset(); setEnv(v); }} options={[{ value: "stage", label: "stage" }, { value: "prod", label: "prod (approval)" }]} />
            </div>
            <div className="w-56">
              <Toggle checked={containers} onChange={(v) => { reset(); setContainers(v); }} label="Containers built" hint="enables Trivy" />
            </div>
            <div className="w-56">
              <Toggle checked={k8s} onChange={(v) => { reset(); setK8s(v); }} label="Kubernetes involved" hint="enables Kubescape" />
            </div>
            <div className="w-56">
              <Toggle checked={overlay} onChange={setOverlay} label="Show KNIGHT coverage" hint="what K_Test_2 runs today" tone="deploy" />
            </div>
          </div>
        </div>
        <div className="flex items-end gap-2 lg:flex-col lg:items-stretch lg:justify-end">
          <button type="button" onClick={run} className="inline-flex items-center justify-center gap-2 rounded-lg bg-deploy px-4 py-2.5 text-sm font-semibold text-bg hover:brightness-110">
            <Play className="size-4" /> Run pipeline
          </button>
          <button type="button" onClick={reset} className="inline-flex items-center justify-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm text-ink-2 hover:text-ink">
            <RotateCcw className="size-4" /> Reset
          </button>
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn("flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3", result.ok ? "border-good/50 bg-good/[0.07]" : "border-critical/50 bg-critical/[0.07]")}>
            {result.ok ? <CircleCheck className="size-5 text-[#53c556]" /> : <Ban className="size-5 text-[#ff8a8a]" />}
            <span className="font-semibold text-ink">{result.ok ? `Deployed to ${env} – all applicable gates passed` : `Pipeline blocked at “${PIPELINE.find((p) => p.id === result.stage)?.label}”`}</span>
            <span className="text-sm text-ink-2">{result.ok ? "Infrastructure changed only after every gate passed." : "Nothing was applied. Follow the remediation flow, push a fix, and the pipeline re-runs from the start."}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* stage list */}
        <ol className="relative space-y-2" aria-label="Pipeline stages">
          {PIPELINE.map((s, i) => {
            const status = st(s.id);
            const applicable = applies(s);
            const phaseStart = i === 0 || PIPELINE[i - 1].phase !== s.phase;
            return (
              <li key={s.id} id={s.id} className="scroll-mt-24">
                {phaseStart && (
                  <div className="mt-3 mb-1.5 flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase first:mt-0" style={{ color: PHASE_COLOR[s.phase] }}>
                    <span className="h-px w-4" style={{ background: PHASE_COLOR[s.phase] }} /> {s.phase}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setHash(s.id)}
                  className={cn(
                    "relative flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition",
                    selectedId === s.id ? "border-plan/60 bg-plan/[0.07]" : "border-line bg-panel/60 hover:border-line-strong",
                    !applicable && status === "pending" && "opacity-55",
                    status === "fail" && "border-critical/60 bg-critical/[0.08]",
                    status === "pass" && selectedId !== s.id && "border-good/30",
                  )}
                >
                  <StatusIcon status={status} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13.5px] font-medium text-ink">{s.label}</span>
                      {s.gate && (
                        <span title="Security / quality gate" className="text-ink-3">
                          <Lock className="size-3" />
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      <ReqBadge req={s.requirement} condition={s.condition} />
                      {overlay && <Badge tone={s.knight === "none" ? "neutral" : "deploy"}>{COVERAGE_LABEL[s.knight]}</Badge>}
                    </div>
                  </div>
                  <span className="hidden font-mono text-[10.5px] text-ink-3 sm:inline">{status === "skipped" ? "skipped" : status === "blocked" ? "not run" : ""}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* details */}
        <div className="xl:sticky xl:top-6 xl:self-start">
          <AnimatePresence mode="wait">
            <motion.div key={selected.id + selStatus} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="space-y-4 rounded-2xl border border-line bg-panel/80 p-5">
              <div>
                <div className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: PHASE_COLOR[selected.phase] }}>
                  {selected.phase}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xl font-semibold text-ink">{selected.label}</h3>
                  <ReqBadge req={selected.requirement} condition={selected.condition} />
                  {selected.gate && (
                    <Badge tone="security">
                      <ShieldCheck className="size-3" /> Gate
                    </Badge>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-ink-2">{selected.description}</p>
              </div>
              <div className={cn("rounded-lg border px-3 py-2 text-[12.5px]", selected.knight === "none" ? "border-line bg-bg/40 text-ink-2" : "border-deploy/30 bg-deploy/[0.05] text-ink-2")}>
                <span className={cn("font-semibold", selected.knight === "none" ? "text-ink-2" : "text-deploy")}>{COVERAGE_LABEL[selected.knight]}. </span>
                {selected.knightNote}
              </div>
              <CodeBlock code={selected.command} lang={selected.command.startsWith("on:") || selected.command.startsWith("environment") || selected.command.includes("@v") ? "yaml" : "bash"} title="command / step" showLineNumbers={false} />
              {selected.config && <CodeBlock code={selected.config.code} lang={selected.config.lang} title={selected.config.title} badge={<SourceBadge kind="demo" />} maxHeight="14rem" />}
              <div>
                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-ink-3 uppercase">
                  {selStatus === "fail" ? "Failure output" : "Expected result"} <SourceBadge kind="sim" />
                </div>
                <CodeBlock code={selStatus === "fail" && selected.failure ? selected.failure : selected.success} lang="console" showLineNumbers={false} copy={false} />
                {selStatus !== "fail" && selected.failure && (
                  <details className="mt-2 text-xs text-ink-3">
                    <summary className="cursor-pointer hover:text-ink-2">What failure looks like</summary>
                    <CodeBlock code={selected.failure} lang="console" showLineNumbers={false} copy={false} className="mt-2" />
                  </details>
                )}
              </div>
              {selected.failureHandling && (
                <div className={cn("rounded-lg border p-3", selStatus === "fail" ? "border-critical/40 bg-critical/[0.06]" : "border-line bg-bg/40")}>
                  <div className="mb-1 text-xs font-semibold text-ink-2">Failure handling</div>
                  <p className="text-[13px] text-ink-2">{selected.failureHandling}</p>
                  {selected.remediation && (
                    <ol className="mt-3 space-y-1.5">
                      {selected.remediation.map((r, i) => (
                        <motion.li key={r} initial={selStatus === "fail" ? { opacity: 0, x: -6 } : false} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.15 }} className="flex items-center gap-2 text-[13px] text-ink-2">
                          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-serious/15 font-mono text-[10px] text-serious">{i + 1}</span>
                          <Wrench className="size-3.5 text-ink-3" /> {r}
                        </motion.li>
                      ))}
                      <li className="flex items-center gap-2 pl-7 text-[12px] text-plan">↺ pipeline re-runs from “GitHub Repository”</li>
                    </ol>
                  )}
                </div>
              )}
              {selected.toolSlug && (
                <Link href={`/tools/${selected.toolSlug}`} className="inline-flex items-center gap-1 text-sm text-plan hover:underline">
                  Open the {selected.label.split(" /")[0]} deep-dive <ArrowUpRight className="size-4" />
                </Link>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function StatusIcon({ status }: { status: StageStatus }) {
  switch (status) {
    case "running":
      return <Loader2 className="size-5 shrink-0 animate-spin text-plan" />;
    case "pass":
      return <CircleCheck className="size-5 shrink-0 text-[#53c556]" />;
    case "fail":
      return <CircleX className="size-5 shrink-0 text-[#ff8a8a]" />;
    case "skipped":
      return <SkipForward className="size-5 shrink-0 text-ink-3" />;
    case "blocked":
      return <Ban className="size-5 shrink-0 text-ink-3" />;
    default:
      return <CircleDashed className="size-5 shrink-0 text-ink-3" />;
  }
}

function ReqBadge({ req, condition }: { req: PipelineStage["requirement"]; condition?: PipelineStage["condition"] }) {
  const tone = req === "mandatory" ? "plan" : req === "optional" ? "neutral" : "warn";
  const cond = condition === "containers" ? "containers" : condition === "kubernetes" ? "Kubernetes" : condition === "prod" ? "production" : null;
  return (
    <Badge tone={tone}>
      {REQUIREMENT_META[req].label}
      {cond ? ` · ${cond}` : ""}
    </Badge>
  );
}
