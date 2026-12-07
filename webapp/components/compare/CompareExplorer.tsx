"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Equal, Trophy } from "lucide-react";
import { useState } from "react";
import { COMPARE } from "@/data/compare";
import { repoFiles } from "@/data/generated/repo-files";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { Segmented } from "@/components/tools/demos/shared";

export function CompareExplorer() {
  const [open, setOpen] = useState<string>("backend");
  const [filter, setFilter] = useState<"all" | "terragrunt" | "tie">("all");
  const rows = COMPARE.filter((c) => filter === "all" || c.edge === filter);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented value={filter} onChange={setFilter} options={[{ value: "all", label: `All dimensions (${COMPARE.length})` }, { value: "terragrunt", label: "Terragrunt advantage" }, { value: "tie", label: "Comparable" }]} />
        <span className="text-xs text-ink-3">Click a row to compare the real files.</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <div className="hidden grid-cols-[200px_1fr_1fr_110px] gap-4 bg-panel-2 px-4 py-2.5 text-xs font-medium text-ink-3 md:grid">
          <span>Dimension</span>
          <span className="text-[#c4b5fd]">Terraform (terraform/)</span>
          <span className="text-terragrunt">Terragrunt (terragrunt/)</span>
          <span>Edge</span>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((c) => {
            const isOpen = open === c.id;
            return (
              <li key={c.id} className="bg-panel/50">
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? "" : c.id)} className="grid w-full gap-2 px-4 py-3 text-left hover:bg-elevated/40 md:grid-cols-[200px_1fr_1fr_110px] md:gap-4">
                  <span className="flex items-center gap-2 font-medium text-ink">
                    <ChevronDown className={cn("size-4 shrink-0 text-ink-3 transition-transform", isOpen && "rotate-180")} /> {c.title}
                  </span>
                  <span className="text-[13px] text-ink-2">
                    <span className="mr-1 font-semibold text-[#c4b5fd] md:hidden">Terraform:</span>
                    {c.terraform}
                  </span>
                  <span className="text-[13px] text-ink-2">
                    <span className="mr-1 font-semibold text-terragrunt md:hidden">Terragrunt:</span>
                    {c.terragrunt}
                  </span>
                  <span className="text-xs">
                    {c.edge === "tie" ? (
                      <span className="inline-flex items-center gap-1 text-ink-3">
                        <Equal className="size-3.5" /> Comparable
                      </span>
                    ) : (
                      <span className={cn("inline-flex items-center gap-1", c.edge === "terragrunt" ? "text-terragrunt" : "text-[#c4b5fd]")}>
                        <Trophy className="size-3.5" /> {c.edge === "terragrunt" ? "Terragrunt" : "Terraform"}
                      </span>
                    )}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (c.terraformRef || c.terragruntRef) && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="grid gap-3 border-t border-line bg-bg/40 p-4 lg:grid-cols-2">
                        {c.terraformRef ? (
                          <CodeBlock code={repoFiles[c.terraformRef].content} lang={repoFiles[c.terraformRef].language} title={c.terraformRef} badge={<SourceBadge kind="repo" path={c.terraformRef} />} maxHeight="22rem" />
                        ) : (
                          <p className="rounded-lg border border-dashed border-line p-4 text-sm text-ink-3">No raw-Terraform equivalent in the repository.</p>
                        )}
                        {c.terragruntRef ? (
                          <CodeBlock code={repoFiles[c.terragruntRef].content} lang={repoFiles[c.terragruntRef].language} title={c.terragruntRef} badge={<SourceBadge kind="repo" path={c.terragruntRef} />} maxHeight="22rem" />
                        ) : (
                          <p className="rounded-lg border border-dashed border-line p-4 text-sm text-ink-3">No Terragrunt equivalent in the repository.</p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
