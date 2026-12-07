"use client";

import { motion } from "framer-motion";
import { ArrowDown, Database, FileCode2, FolderOpen, Layers, Sparkles } from "lucide-react";
import { useState } from "react";
import { STATE_BACKENDS } from "@/data/repo";
import { cn } from "@/lib/utils";

type Focus = "none" | "backend" | "module" | "state";

function FileChip({ name, dup, gen, focus }: { name: string; dup?: boolean; gen?: boolean; focus?: boolean }) {
  return (
    <motion.span
      animate={focus ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={focus ? { repeat: Infinity, duration: 1.2 } : {}}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px]",
        focus && dup ? "border-critical/70 bg-critical/15 text-[#ff8a8a]" : focus && gen ? "border-terragrunt/70 bg-terragrunt/15 text-terragrunt" : focus ? "border-plan/60 bg-plan/10 text-ink" : "border-line bg-bg/50 text-ink-2",
      )}
    >
      {gen ? <Sparkles className="size-3" /> : <FileCode2 className="size-3" />}
      {name}
    </motion.span>
  );
}

export function ArchitectureDiagram() {
  const [focus, setFocus] = useState<Focus>("backend");
  const F = (f: Focus) => focus === f;

  return (
    <div className="rounded-2xl border border-line bg-panel/70 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-ink">Architecture – same S3 resources, two structures</h3>
        <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-bg/50 p-1 text-xs">
          {([
            ["backend", "Backend config"],
            ["module", "Resource code"],
            ["state", "State storage"],
            ["none", "Clear"],
          ] as const).map(([f, l]) => (
            <button key={f} type="button" onClick={() => setFocus(f)} className={cn("rounded-md px-2.5 py-1", focus === f ? "bg-elevated text-ink" : "text-ink-3 hover:text-ink-2")}>
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Terraform */}
        <div className="rounded-xl border border-terraform/30 bg-terraform/[0.04] p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#c4b5fd]">
            <FolderOpen className="size-4" /> terraform/
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(["stage", "prod"] as const).map((env) => (
              <div key={env} className="rounded-lg border border-line bg-panel-2/60 p-3">
                <div className="mb-2 font-mono text-xs text-ink">{env}/</div>
                <div className="flex flex-wrap gap-1">
                  <FileChip name="backend.tf" dup focus={F("backend")} />
                  <FileChip name="main.tf" dup focus={F("module")} />
                  <FileChip name="variables.tf" dup focus={F("module")} />
                  <FileChip name="outputs.tf" dup focus={F("module")} />
                </div>
              </div>
            ))}
          </div>
          <ArrowDown className="mx-auto my-2 size-4 text-ink-3" />
          <div className="mb-1 text-center text-[11px] text-ink-3">bootstrap-terraform-backend.sh creates these first</div>
          <div className="grid grid-cols-2 gap-3">
            {STATE_BACKENDS.terraform.map((b) => (
              <div key={b.env} className={cn("rounded-lg border p-2.5 text-[11px]", F("state") ? "border-aws/60 bg-aws/10" : "border-line bg-panel-2/50")}>
                <div className="flex items-center gap-1 font-mono text-ink">
                  <Database className="size-3 text-aws" /> {b.bucket}
                </div>
                <div className="mt-0.5 font-mono text-ink-3">key: {b.key}</div>
                <div className="font-mono text-ink-3">lock: {b.lock}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-2">
            {F("backend") && "Two hand-written backend.tf files that differ only in bucket, key and lock table."}
            {F("module") && "Resources, variables and outputs are copied into each environment."}
            {F("state") && "Two state buckets and two lock tables, created by a script before init."}
            {F("none") && "Each environment is an independent root module."}
          </p>
        </div>

        {/* Terragrunt */}
        <div className="rounded-xl border border-terragrunt/30 bg-terragrunt/[0.04] p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-terragrunt">
            <FolderOpen className="size-4" /> terragrunt/
          </div>
          <div className={cn("mx-auto mb-2 w-fit rounded-lg border p-2.5 text-center", F("backend") ? "border-terragrunt/70 bg-terragrunt/10" : "border-line bg-panel-2/60")}>
            <FileChip name="terragrunt.hcl (root)" focus={F("backend")} />
            <div className="mt-1 text-[10.5px] text-ink-3">remote_state · generate &quot;provider&quot; · inputs</div>
          </div>
          <div className="mb-2 text-center text-[11px] text-ink-3">include &quot;root&quot; ↓</div>
          <div className="grid grid-cols-2 gap-3">
            {(["stage", "prod"] as const).map((env) => (
              <div key={env} className="rounded-lg border border-line bg-panel-2/60 p-3">
                <div className="mb-2 font-mono text-xs text-ink">{env}/</div>
                <div className="flex flex-wrap gap-1">
                  <FileChip name="terragrunt.hcl" />
                  <FileChip name="backend.tf" gen focus={F("backend")} />
                  <FileChip name="provider.tf" gen focus={F("backend")} />
                </div>
              </div>
            ))}
          </div>
          <div className="my-2 flex items-center justify-center gap-2 text-[11px] text-ink-3">
            <Layers className="size-3.5" /> source = ../modules//s3-bucket
          </div>
          <div className={cn("mx-auto w-fit rounded-lg border p-2.5", F("module") ? "border-plan/60 bg-plan/10" : "border-line bg-panel-2/60")}>
            <div className="mb-1 font-mono text-xs text-ink">modules/s3-bucket/</div>
            <div className="flex flex-wrap gap-1">
              <FileChip name="main.tf" focus={F("module")} />
              <FileChip name="variables.tf" focus={F("module")} />
              <FileChip name="outputs.tf" focus={F("module")} />
              <FileChip name="versions.tf" focus={F("module")} />
            </div>
          </div>
          <ArrowDown className="mx-auto my-2 size-4 text-ink-3" />
          <div className={cn("rounded-lg border p-2.5 text-[11px]", F("state") ? "border-aws/60 bg-aws/10" : "border-line bg-panel-2/50")}>
            <div className="flex items-center gap-1 font-mono text-ink">
              <Database className="size-3 text-aws" /> knight-tfstate-&lt;account-id&gt; <span className="text-ink-3">(auto-created)</span>
            </div>
            <div className="mt-0.5 font-mono text-ink-3">keys: stage/terraform.tfstate · prod/terraform.tfstate</div>
            <div className="font-mono text-ink-3">lock: knight-terragrunt-locks</div>
          </div>
          <p className="mt-3 text-xs text-ink-2">
            {F("backend") && "One remote_state block generates backend.tf (and provider.tf) for every environment."}
            {F("module") && "Resource code lives once in the module; environments pass only inputs."}
            {F("state") && "One account-scoped bucket and lock table; keys derived from the folder path."}
            {F("none") && "Root config + thin children + a shared module."}
          </p>
        </div>
      </div>
    </div>
  );
}
