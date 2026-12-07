"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { STATUS_META, type RepoStatus } from "@/data/repo";
import { TOOL_CATEGORIES, TOOLS, type ToolCategory } from "@/data/tools";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./StatusBadge";

const STAGE_COLOR = { design: "var(--color-design)", plan: "var(--color-plan)", security: "var(--color-security)", deploy: "var(--color-deploy)" } as const;
const STAGE_LABEL = { design: "Design", plan: "Plan & Validate", security: "Security", deploy: "Deploy" } as const;

export function ToolExplorer() {
  const [cat, setCat] = useState<ToolCategory | "All">("All");
  const [status, setStatus] = useState<RepoStatus | "all">("all");
  const [q, setQ] = useState("");

  const tools = useMemo(() => {
    const s = q.toLowerCase();
    return TOOLS.filter((t) => (cat === "All" || t.category === cat) && (status === "all" || t.status === status) && (!s || `${t.name} ${t.tagline} ${t.keywords.join(" ")} ${t.commands.map((c) => c.command).join(" ")}`.toLowerCase().includes(s)));
  }, [cat, status, q]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tools or commands (e.g. sarif, rego, cve)" aria-label="Search tools" className="w-full rounded-lg border border-line bg-panel/70 py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-3 focus:border-plan/50 focus:outline-none" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "implemented", "documented", "reference"] as const).map((s) => (
            <button key={s} type="button" onClick={() => setStatus(s)} title={s === "all" ? undefined : STATUS_META[s].description} className={cn("rounded-md border px-2.5 py-1 text-xs", status === s ? "border-line-strong bg-elevated text-ink" : "border-line text-ink-3 hover:text-ink-2")}>
              {s === "all" ? "All statuses" : STATUS_META[s].label}
              <span className="ml-1.5 text-ink-3">{s === "all" ? TOOLS.length : TOOLS.filter((t) => t.status === s).length}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(["All", ...TOOL_CATEGORIES] as const).map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} className={cn("rounded-full border px-3 py-1 text-xs transition", cat === c ? "border-security/60 bg-security/10 text-ink" : "border-line text-ink-2 hover:border-line-strong")}>
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tools.map((t, i) => (
          <motion.div key={t.slug} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}>
            <Link href={`/tools/${t.slug}`} className="group flex h-full flex-col rounded-xl border border-line bg-panel/70 p-4 transition hover:-translate-y-0.5 hover:border-line-strong hover:bg-panel">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] text-ink-3">{t.category}</div>
                  <h3 className="text-base font-semibold text-ink">{t.name}</h3>
                </div>
                <ArrowUpRight className="size-4 text-ink-3 transition group-hover:text-ink" />
              </div>
              <p className="mb-3 flex-1 text-[13px] leading-relaxed text-ink-2">{t.tagline}</p>
              <div className="mb-3 truncate rounded-md border border-line bg-bg/50 px-2 py-1 font-mono text-[11px] text-ink-2">$ {t.commands[0].command}</div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={t.status} />
                <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-3">
                  <span className="size-2 rounded-full" style={{ background: STAGE_COLOR[t.stage] }} />
                  {STAGE_LABEL[t.stage]}
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
      {tools.length === 0 && <p className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-ink-3">No tools match these filters.</p>}
    </div>
  );
}
