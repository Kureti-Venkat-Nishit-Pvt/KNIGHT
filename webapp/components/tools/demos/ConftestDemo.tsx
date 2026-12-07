"use client";

import { motion } from "framer-motion";
import { DoorClosed, DoorOpen } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { CommandLine, DemoFrame, Label, Segmented, Toggle } from "./shared";

type Kind = "deny" | "warn";
interface Rule {
  id: string;
  kind: Kind;
  title: string;
  /** does the KNIGHT plan satisfy it? */
  satisfied: boolean;
  message: string;
}

const RULES: Rule[] = [
  { id: "pab", kind: "deny", title: "Public access must be blocked", satisfied: true, message: "aws_s3_bucket.app_storage: public access block missing" },
  { id: "enc", kind: "deny", title: "Encryption required", satisfied: true, message: "aws_s3_bucket.app_storage: no SSE configuration" },
  { id: "owner", kind: "deny", title: "Owner tag required", satisfied: false, message: "aws_s3_bucket.app_storage: missing required tag 'Owner'" },
  { id: "versioning", kind: "warn", title: "Versioning recommended", satisfied: true, message: "aws_s3_bucket.app_storage: versioning not enabled" },
  { id: "lifecycle", kind: "warn", title: "Lifecycle rules recommended", satisfied: false, message: "aws_s3_bucket.app_storage: consider lifecycle rules for cost control" },
];

type Out = "stdout" | "table" | "json" | "tap" | "github";

export function ConftestDemo() {
  const [enabled, setEnabled] = useState<string[]>(["pab", "enc", "owner", "lifecycle"]);
  const [failOnWarn, setFailOnWarn] = useState(false);
  const [out, setOut] = useState<Out>("stdout");

  const active = RULES.filter((r) => enabled.includes(r.id));
  const failures = active.filter((r) => r.kind === "deny" && !r.satisfied);
  const warnings = active.filter((r) => r.kind === "warn" && !r.satisfied);
  const passed = active.filter((r) => r.satisfied);
  const blocked = failures.length > 0 || (failOnWarn && warnings.length > 0);
  const summary = `${active.length} tests, ${passed.length} passed, ${warnings.length} warnings, ${failures.length} failures, 0 exceptions`;

  const rendered = (() => {
    switch (out) {
      case "stdout":
        return [...warnings.map((w) => `WARN - tfplan.json - main - ${w.message}`), ...failures.map((f) => `FAIL - tfplan.json - main - ${f.message}`), "", summary].join("\n");
      case "table":
        return [
          "┌─────────┬─────────────┬───────────┬──────────────────────────────────────────────┐",
          "│ RESULT  │ FILE        │ NAMESPACE │ MESSAGE                                      │",
          "├─────────┼─────────────┼───────────┼──────────────────────────────────────────────┤",
          ...active.map((r) => `│ ${(r.satisfied ? "success" : r.kind === "deny" ? "failure" : "warning").padEnd(7)} │ tfplan.json │ main      │ ${(r.satisfied ? "SUCCESS" : r.message).slice(0, 44).padEnd(44)} │`),
          "└─────────┴─────────────┴───────────┴──────────────────────────────────────────────┘",
        ].join("\n");
      case "json":
        return JSON.stringify([{ filename: "tfplan.json", namespace: "main", successes: passed.length, warnings: warnings.map((w) => ({ msg: w.message })), failures: failures.map((f) => ({ msg: f.message })) }], null, 2);
      case "tap":
        return [`1..${active.length}`, ...active.map((r, i) => `${r.satisfied || r.kind === "warn" ? "ok" : "not ok"} ${i + 1} - tfplan.json - main - ${r.satisfied ? r.title : r.message}${!r.satisfied && r.kind === "warn" ? " # warn" : ""}`)].join("\n");
      case "github":
        return [...warnings.map((w) => `::warning file=tfplan.json::(main) ${w.message}`), ...failures.map((f) => `::error file=tfplan.json::(main) ${f.message}`), summary].join("\n");
    }
  })();

  const rego = `package main\n\nimport rego.v1\n\n${active
    .map((r) => `${r.kind} contains msg if {\n  # ${r.title}\n  ...\n  msg := "${r.message}"\n}`)
    .join("\n\n")}`;

  return (
    <DemoFrame title="Deployment policy gate" description="Conftest turns OPA policies into a pass/fail gate. Choose which deny and warn rules apply to KNIGHT's stage plan, decide whether warnings should block, and pick an output format for your CI system.">
      <div className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)_260px]">
        <div className="space-y-2">
          <Label>Rules in policy/</Label>
          {RULES.map((r) => (
            <Toggle
              key={r.id}
              checked={enabled.includes(r.id)}
              onChange={(v) => setEnabled((s) => (v ? [...s, r.id] : s.filter((x) => x !== r.id)))}
              label={
                <span className="flex items-center gap-2">
                  <span className={cn("rounded px-1 font-mono text-[10px] font-semibold uppercase", r.kind === "deny" ? "bg-critical/20 text-[#ff8a8a]" : "bg-warn/15 text-warn")}>{r.kind}</span>
                  {r.title}
                </span>
              }
              hint={r.satisfied ? "KNIGHT plan satisfies this" : "KNIGHT plan violates this"}
            />
          ))}
          <Toggle checked={failOnWarn} onChange={setFailOnWarn} label={<span className="font-mono text-[12px]">--fail-on-warn</span>} hint="Treat warnings as failures (stricter prod gate)" tone="security" />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Segmented value={out} onChange={setOut} options={(["stdout", "table", "json", "tap", "github"] as Out[]).map((o) => ({ value: o, label: o }))} />
          </div>
          <CommandLine command={`conftest test tfplan.json -p policy/${failOnWarn ? " --fail-on-warn" : ""}${out !== "stdout" ? ` -o ${out}` : ""}`} />
          <CodeBlock code={rendered} lang={out === "json" ? "json" : "console"} title={`output (${out})`} maxHeight="18rem" />
          <CodeBlock code={rego} lang="rego" title="policy/main.rego (outline)" maxHeight="12rem" />
        </div>
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-line bg-bg/40 p-5 text-center">
          <motion.div key={String(blocked)} initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} className={cn("grid size-24 place-items-center rounded-2xl border-2", blocked ? "border-critical bg-critical/10 text-[#ff8a8a]" : "border-good bg-good/10 text-[#53c556]")}>
            {blocked ? <DoorClosed className="size-12" /> : <DoorOpen className="size-12" />}
          </motion.div>
          <div className={cn("text-lg font-semibold", blocked ? "text-[#ff8a8a]" : "text-[#53c556]")}>{blocked ? "Deployment blocked" : "Deployment allowed"}</div>
          <div className="font-mono text-xs text-ink-3">exit code {blocked ? 1 : 0}</div>
          <p className="text-xs text-ink-2">{blocked ? (failures.length ? `${failures.length} deny rule(s) failed` : "warnings escalated by --fail-on-warn") : warnings.length ? `${warnings.length} warning(s) – not blocking` : "all rules satisfied"} → terraform apply {blocked ? "never starts" : "may run"}.</p>
        </div>
      </div>
    </DemoFrame>
  );
}
