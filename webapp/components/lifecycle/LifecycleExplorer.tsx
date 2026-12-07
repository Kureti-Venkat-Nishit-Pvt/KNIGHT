"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, FileCode2, Pause, Play, PencilRuler, Rocket, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LIFECYCLE, type LifecycleStage } from "@/data/lifecycle";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ui/CodeBlock";

const STAGE_ICON = { design: PencilRuler, plan: ShieldCheck, deploy: Rocket } as const;

export function LifecycleExplorer() {
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  const [selected, setSelected] = useState<{ stage: LifecycleStage["id"]; tool: string }>({ stage: "design", tool: "terraform" });

  // advance the animated "change" through the 3 stages; tools pulse in order
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setTick((t) => (t + 1) % 3), 2600);
    return () => window.clearInterval(id);
  }, [playing]);

  const activeStage = LIFECYCLE[tick];
  const stage = LIFECYCLE.find((s) => s.id === selected.stage)!;
  const tool = stage.tools.find((t) => t.id === selected.tool) ?? stage.tools[0];

  return (
    <div className="space-y-6">
      <div className="relative rounded-2xl border border-line bg-panel/60 p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-ink-2">
            <FileCode2 className="size-4 text-terraform" />
            A change to <span className="font-mono text-ink">terraform/stage/main.tf</span> moving through the lifecycle
          </div>
          <button type="button" onClick={() => setPlaying((p) => !p)} className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-xs text-ink-2 hover:text-ink">
            {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />} {playing ? "Pause" : "Play"}
          </button>
        </div>

        {/* track */}
        <div className="relative mb-5 hidden h-10 md:block">
          <div className="absolute inset-x-[8%] top-1/2 h-1 -translate-y-1/2 rounded-full bg-gradient-to-r from-design via-plan to-deploy opacity-30" />
          <motion.div
            className="absolute top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border border-line-strong bg-elevated px-3 py-1 font-mono text-[11px] text-ink shadow-lg"
            animate={{ left: `${[16.6, 50, 83.3][tick]}%` }}
            transition={{ type: "spring", stiffness: 60, damping: 14 }}
          >
            <span className="size-2 rounded-full" style={{ background: activeStage.color }} />
            {["main.tf", "tfplan", "S3 bucket"][tick]}
          </motion.div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {LIFECYCLE.map((s, si) => {
            const Icon = STAGE_ICON[s.id];
            const isActive = tick === si;
            return (
              <div key={s.id} className="flex items-stretch gap-3">
                <motion.div
                  animate={{ borderColor: isActive ? s.color : "var(--color-line)" }}
                  className="relative flex-1 overflow-hidden rounded-xl border-2 bg-bg/40 p-4"
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-1" style={{ background: s.color, opacity: isActive ? 1 : 0.35 }} />
                  <div className="mb-1 flex items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-lg" style={{ background: `color-mix(in oklab, ${s.color} 18%, transparent)`, color: s.color }}>
                      <Icon className="size-4" />
                    </span>
                    <div>
                      <div className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: s.color }}>
                        Stage {si + 1}
                      </div>
                      <div className="text-base font-semibold text-ink">{s.title}</div>
                    </div>
                  </div>
                  <p className="mb-3 text-xs text-ink-3">{s.subtitle}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {s.tools.map((t, ti) => {
                      const sel = selected.stage === s.id && selected.tool === t.id;
                      return (
                        <motion.button
                          key={t.id}
                          type="button"
                          onClick={() => setSelected({ stage: s.id, tool: t.id })}
                          animate={isActive && playing ? { opacity: [0.6, 1, 0.6] } : { opacity: 1 }}
                          transition={isActive && playing ? { duration: 1.6, delay: ti * 0.18, repeat: Infinity } : {}}
                          className={cn("rounded-md border px-2 py-1 text-[12px] transition-colors", sel ? "text-ink" : "border-line bg-panel-2/70 text-ink-2 hover:text-ink")}
                          style={sel ? { borderColor: s.color, background: `color-mix(in oklab, ${s.color} 15%, transparent)` } : undefined}
                        >
                          {t.name}
                        </motion.button>
                      );
                    })}
                  </div>
                  <div className="mt-3 border-t border-line pt-2 text-[11px] text-ink-3">
                    Output: <span className="font-mono text-ink-2">{s.artifact}</span>
                  </div>
                </motion.div>
                {si < 2 && <ArrowRight className="hidden size-5 shrink-0 self-center text-ink-3 md:block" />}
              </div>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={stage.id + tool.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="grid gap-4 rounded-2xl border bg-panel/70 p-5 lg:grid-cols-2" style={{ borderColor: `color-mix(in oklab, ${stage.color} 45%, var(--color-line))` }}>
          <div>
            <div className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: stage.color }}>
              {stage.title}
            </div>
            <h3 className="mt-1 text-xl font-semibold text-ink">{tool.name}</h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-semibold text-ink-3">Purpose</dt>
                <dd className="mt-0.5 text-ink-2">{tool.purpose}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-ink-3">Position in the workflow</dt>
                <dd className="mt-0.5 text-ink-2">{tool.position}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-ink-3">In the KNIGHT repository</dt>
                <dd className="mt-0.5 text-ink-2">{tool.inKnight}</dd>
              </div>
            </dl>
            {tool.href && (
              <Link href={tool.href} className="mt-4 inline-flex items-center gap-1 text-sm font-medium hover:underline" style={{ color: stage.color }}>
                Explore {tool.name} <ArrowUpRight className="size-4" />
              </Link>
            )}
          </div>
          {tool.command && (
            <div className="min-w-0">
              <div className="mb-1.5 text-xs font-semibold text-ink-3">Typical usage</div>
              <CodeBlock code={tool.command} lang={tool.command.startsWith("-") || tool.command.includes("{") || tool.command.includes("=") ? "hcl" : "bash"} showLineNumbers={false} />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
