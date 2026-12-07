"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CircleCheck, Clock, Hand, SkipForward } from "lucide-react";
import { useState } from "react";
import { WORKFLOW_EXAMPLES, type WorkflowExample } from "@/data/github-actions";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { Segmented } from "@/components/tools/demos/shared";

type Event = "pr" | "push" | "schedule";

function jobState(job: WorkflowExample["jobs"][number], event: Event): "run" | "skip" | "approval" {
  if (job.when === "schedule") return event === "schedule" ? "run" : "skip";
  if (event === "schedule") return "skip";
  if (job.when === "push") return event === "push" ? "run" : "skip";
  if (job.when === "approval") return event === "push" ? "approval" : "skip";
  return "run";
}

function JobGraph({ wf, event }: { wf: WorkflowExample; event: Event }) {
  // layer jobs by their `needs` depth
  const depth = (id: string): number => {
    const j = wf.jobs.find((x) => x.id === id);
    return j?.needs?.length ? 1 + Math.max(...j.needs.map(depth)) : 0;
  };
  const layers: WorkflowExample["jobs"][] = [];
  wf.jobs.forEach((j) => {
    const d = depth(j.id);
    (layers[d] ??= []).push(j);
  });

  return (
    <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
      {layers.map((layer, li) => (
        <div key={li} className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
          <div className="flex flex-col gap-2">
            {layer.map((j) => {
              const s = jobState(j, event);
              return (
                <motion.div key={j.id + event} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: li * 0.15 }} className={cn("min-w-48 rounded-lg border px-3 py-2", s === "run" ? "border-good/50 bg-good/[0.06]" : s === "approval" ? "border-warn/50 bg-warn/[0.06]" : "border-dashed border-line bg-bg/30 opacity-60")}>
                  <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
                    {s === "run" ? <CircleCheck className="size-4 text-[#53c556]" /> : s === "approval" ? <Hand className="size-4 text-warn" /> : <SkipForward className="size-4 text-ink-3" />}
                    {j.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-ink-3">{s === "run" ? "runs" : s === "approval" ? "waits for environment approval" : "skipped for this event"}</div>
                  {j.matrix && s !== "skip" && (
                    <div className="mt-1.5 flex gap-1">
                      {j.matrix.map((m) => (
                        <span key={m} className="rounded border border-line bg-bg/50 px-1.5 font-mono text-[10.5px] text-ink-2">
                          {m}
                        </span>
                      ))}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
          {li < layers.length - 1 && <ArrowRight className="mx-auto size-4 rotate-90 text-ink-3 md:rotate-0" />}
        </div>
      ))}
    </div>
  );
}

export function GhaExplorer() {
  const [id, setId] = useState(WORKFLOW_EXAMPLES[0].id);
  const [hl, setHl] = useState<number | null>(null);
  const [event, setEvent] = useState<Event>("pr");
  const wf = WORKFLOW_EXAMPLES.find((w) => w.id === id)!;
  const hasSchedule = wf.jobs.some((j) => j.when === "schedule");
  const effectiveEvent: Event = hasSchedule ? "schedule" : event === "schedule" ? "pr" : event;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Workflow examples">
        {WORKFLOW_EXAMPLES.map((w) => (
          <button
            key={w.id}
            role="tab"
            aria-selected={w.id === id}
            type="button"
            onClick={() => {
              setId(w.id);
              setHl(null);
            }}
            className={cn("inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[13px] transition", w.id === id ? "border-azure/60 bg-azure/10 text-ink" : "border-line bg-panel/60 text-ink-2 hover:text-ink")}
          >
            <span className={cn("size-1.5 rounded-full", w.source === "repo" ? "bg-deploy" : "bg-ink-3")} />
            {w.title}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={wf.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-panel/70 px-5 py-4">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-ink">{wf.title}</h3>
                {wf.source === "repo" && wf.path ? <SourceBadge kind="repo" path={wf.path} /> : <SourceBadge kind="demo" />}
              </div>
              <p className="mt-1 text-sm text-ink-2">{wf.summary}</p>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-panel/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold tracking-wider text-ink-3 uppercase">Job graph</span>
              {hasSchedule ? (
                <span className="inline-flex items-center gap-1 text-xs text-ink-2">
                  <Clock className="size-3.5" /> on: schedule (cron) / workflow_dispatch
                </span>
              ) : (
                <Segmented value={effectiveEvent} onChange={setEvent} options={[{ value: "pr", label: "pull_request" }, { value: "push", label: "push to K_Test_2" }]} />
              )}
            </div>
            <JobGraph wf={wf} event={effectiveEvent} />
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <CodeBlock code={wf.yaml} lang="yaml" title={wf.path ?? `${wf.id}.yml (demonstration)`} highlightLines={hl !== null ? wf.highlights[hl].lines : []} maxHeight="38rem" />
            <div className="space-y-2">
              <div className="text-xs font-semibold tracking-wider text-ink-3 uppercase">Annotations – click to highlight</div>
              {wf.highlights.map((h, i) => (
                <button key={h.label} type="button" onClick={() => setHl(hl === i ? null : i)} className={cn("w-full rounded-lg border px-3 py-2.5 text-left transition", hl === i ? "border-plan/60 bg-plan/[0.08]" : "border-line bg-bg/40 hover:border-line-strong")}>
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-ink">{h.label}</span>
                    <span className="font-mono text-[10.5px] text-ink-3">{h.lines.length ? `L${h.lines[0]}${h.lines.length > 1 ? `–${h.lines[h.lines.length - 1]}` : ""}` : ""}</span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-ink-2">{h.text}</p>
                </button>
              ))}
              {wf.id === "tf-repo" && <p className="text-[11px] text-ink-3">Displayed from the synced snapshot; credential-like comment lines are stripped during sync.</p>}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
