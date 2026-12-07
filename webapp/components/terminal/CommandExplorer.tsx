"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, Lightbulb, Play, Search, ShieldAlert, Workflow } from "lucide-react";
import { useMemo, useState } from "react";
import { COMMAND_CATEGORIES, TERRAFORM_COMMANDS, type CommandCategory } from "@/data/terraform-commands";
import { useHash } from "@/hooks/useHash";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { CopyButton } from "@/components/ui/CopyButton";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { RUN_EVENT } from "./TerraformTerminal";

const CAT_TONE: Record<CommandCategory, "deploy" | "plan" | "design" | "aws" | "terraform"> = {
  Lifecycle: "deploy",
  Quality: "plan",
  Inspection: "design",
  State: "aws",
  Advanced: "terraform",
};

function runInTerminal(cmd: string) {
  window.dispatchEvent(new CustomEvent(RUN_EVENT, { detail: cmd }));
}

/** Commands whose examples can be executed by the simulator verbatim. */
const SIMULATABLE = /^terraform (init|fmt|validate|plan|apply|destroy|show|output|state|import|providers|graph|workspace|console|taint|untaint|version)\b/;

export function CommandExplorer() {
  const [hash, setHash] = useHash();
  const [filter, setFilter] = useState<CommandCategory | "All">("All");
  const [query, setQuery] = useState("");
  const selectedId = hash.startsWith("cmd-") ? hash.slice(4) : "init";
  const cmd = TERRAFORM_COMMANDS.find((c) => c.id === selectedId) ?? TERRAFORM_COMMANDS[0];

  const list = useMemo(() => {
    const q = query.toLowerCase();
    return TERRAFORM_COMMANDS.filter((c) => (filter === "All" || c.category === filter) && (!q || `${c.name} ${c.summary} ${c.description}`.toLowerCase().includes(q)));
  }, [filter, query]);

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <div className="rounded-xl border border-line bg-panel/70 p-3">
        <div className="relative mb-3">
          <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-3" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter commands…" aria-label="Filter commands" className="w-full rounded-md border border-line bg-bg/60 py-1.5 pr-2 pl-8 text-sm text-ink placeholder:text-ink-3 focus:border-plan/50 focus:outline-none" />
        </div>
        <div className="mb-3 flex flex-wrap gap-1">
          {(["All", ...COMMAND_CATEGORIES] as const).map((c) => (
            <button key={c} type="button" onClick={() => setFilter(c)} className={cn("rounded-md px-2 py-0.5 text-[11px]", filter === c ? "bg-elevated text-ink" : "text-ink-3 hover:text-ink-2")}>
              {c}
            </button>
          ))}
        </div>
        <ul className="max-h-[560px] space-y-0.5 overflow-y-auto">
          {list.map((c) => (
            <li key={c.id} id={`cmd-${c.id}`} className="scroll-mt-24">
              <button
                type="button"
                onClick={() => setHash(`cmd-${c.id}`)}
                className={cn("flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition", c.id === cmd.id ? "bg-elevated" : "hover:bg-elevated/50")}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-mono text-[12.5px] text-ink">{c.name}</div>
                  <div className="truncate text-[11px] text-ink-3">{c.summary}</div>
                </div>
                <Badge tone={CAT_TONE[c.category]}>{c.category}</Badge>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="px-2 py-6 text-center text-xs text-ink-3">No commands match.</li>}
        </ul>
      </div>

      <AnimatePresence mode="wait">
        <motion.article key={cmd.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="min-w-0 rounded-xl border border-line bg-panel/70">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-mono text-lg font-semibold text-ink">{cmd.name}</h3>
                <Badge tone={CAT_TONE[cmd.category]}>{cmd.category}</Badge>
                {cmd.source === "docs" ? <SourceBadge kind="docs" path="docs/01-KNIGHT_TF_Fundamentals_Guide.md" /> : <SourceBadge kind="demo" />}
              </div>
              <p className="mt-1.5 max-w-3xl text-sm text-ink-2">{cmd.description}</p>
            </div>
          </div>

          <div className="grid gap-5 p-5 xl:grid-cols-2">
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 text-xs font-semibold tracking-wider text-ink-3 uppercase">Syntax</div>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg/70 px-3 py-2 font-mono text-[13px] text-ink">
                  <span className="truncate">{cmd.syntax}</span>
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wider text-ink-3 uppercase">Example</span>
                  {SIMULATABLE.test(cmd.example) && (
                    <button type="button" onClick={() => runInTerminal(cmd.example)} className="inline-flex items-center gap-1 rounded-md border border-terraform/40 bg-terraform/10 px-2 py-0.5 text-[11px] text-[#c4b5fd] hover:bg-terraform/20">
                      <Play className="size-3" /> Run in simulator
                    </button>
                  )}
                </div>
                <CodeBlock code={cmd.example} lang="bash" showLineNumbers={false} title="example" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Info icon={<Clock className="size-3.5" />} title="When to use it">
                  {cmd.when}
                </Info>
                <Info icon={<Lightbulb className="size-3.5" />} title="Real-world (KNIGHT)">
                  {cmd.useCase}
                </Info>
              </div>
              {cmd.security && (
                <div className="rounded-lg border border-security/30 bg-security/[0.06] p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-security">
                    <ShieldAlert className="size-3.5" /> Security considerations
                  </div>
                  <p className="text-[13px] leading-relaxed text-ink-2">{cmd.security}</p>
                </div>
              )}
              {cmd.usedIn && (
                <div className="flex items-start gap-2 rounded-lg border border-deploy/30 bg-deploy/[0.05] p-3 text-[13px] text-ink-2">
                  <Workflow className="mt-0.5 size-3.5 shrink-0 text-deploy" />
                  <span>
                    <span className="font-semibold text-deploy">Used in KNIGHT: </span>
                    {cmd.usedIn}
                  </span>
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="text-xs font-semibold tracking-wider text-ink-3 uppercase">Expected output</span>
                  <SourceBadge kind="sim" />
                </div>
                <CodeBlock code={cmd.output} lang="console" showLineNumbers={false} title="stdout" maxHeight="18rem" />
              </div>
              <div>
                <div className="mb-1.5 text-xs font-semibold tracking-wider text-ink-3 uppercase">Variations</div>
                <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
                  {cmd.variations.map((v) => (
                    <li key={v.command} className="flex items-center gap-3 bg-bg/40 px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-mono text-[12px] text-ink" title={v.command}>
                          {v.command}
                        </div>
                        <div className="text-[11px] text-ink-3">{v.purpose}</div>
                      </div>
                      {SIMULATABLE.test(v.command) && (
                        <button type="button" onClick={() => runInTerminal(v.command)} aria-label={`Run ${v.command} in simulator`} className="rounded-md border border-line p-1 text-ink-3 hover:border-terraform/50 hover:text-ink">
                          <Play className="size-3" />
                        </button>
                      )}
                      <CopyButton text={v.command} label="" className="px-1.5" />
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mb-1.5 text-xs font-semibold tracking-wider text-ink-3 uppercase">Related commands</div>
                <div className="flex flex-wrap gap-1.5">
                  {cmd.related.map((r) => {
                    const rc = TERRAFORM_COMMANDS.find((c) => c.id === r);
                    if (!rc) return null;
                    return (
                      <button key={r} type="button" onClick={() => setHash(`cmd-${r}`)} className="inline-flex items-center gap-1 rounded-md border border-line bg-bg/50 px-2 py-1 font-mono text-[11.5px] text-ink-2 hover:border-plan/50 hover:text-ink">
                        {rc.name} <ArrowRight className="size-3" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </motion.article>
      </AnimatePresence>
    </div>
  );
}

function Info({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-bg/40 p-3">
      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-ink-2">
        {icon} {title}
      </div>
      <p className="text-[13px] leading-relaxed text-ink-2">{children}</p>
    </div>
  );
}
