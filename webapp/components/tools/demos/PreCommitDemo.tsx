"use client";

import { GitCommitHorizontal, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { repoFiles } from "@/data/generated/repo-files";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { DemoFrame, Label, Segmented, Toggle } from "./shared";

type Scenario = "clean" | "unformatted" | "invalid" | "insecure";
type Status = "Passed" | "Failed" | "Skipped";

const HOOKS = [
  { id: "terraform_fmt", label: "Terraform fmt", extended: false },
  { id: "terraform_validate", label: "Terraform validate", extended: false },
  { id: "tflint", label: "Terraform validate with tflint", extended: false },
  { id: "tfsec", label: "Terraform validate with tfsec", extended: false },
  { id: "terraform_checkov", label: "Checkov", extended: true },
  { id: "terraform_docs", label: "Terraform docs", extended: true },
];

const SCENARIOS: Record<Scenario, { label: string; files: string[]; fail?: string; detail?: string[] }> = {
  clean: { label: "Clean change", files: ["terraform/stage/main.tf"] },
  unformatted: { label: "Unformatted", files: ["terraform/stage/main.tf"], fail: "terraform_fmt", detail: ["- hook id: terraform_fmt", "- files were modified by this hook", "", "terraform/stage/main.tf"] },
  invalid: { label: "Bad reference", files: ["terraform/stage/outputs.tf"], fail: "terraform_validate", detail: ["- hook id: terraform_validate", "- exit code: 1", "", "Error: Reference to undeclared resource", '  on outputs.tf line 3: value = aws_s3_bucket.app_storge.id'] },
  insecure: { label: "Removed public-access-block", files: ["terraform/stage/main.tf"], fail: "tfsec", detail: ["- hook id: tfsec", "- exit code: 1", "", "Result #1 HIGH No public access block so not blocking public acls", "  aws-s3-block-public-acls  main.tf:17-26"] },
};

const EXTENDED_CFG = `repos:
  - repo: https://github.com/antonbabenko/pre-commit-terraform
    rev: v1.80.0
    hooks:
      - id: terraform_fmt
      - id: terraform_validate
      - id: tflint
      - id: tfsec
      - id: terraform_checkov   # listed in README, not configured
      - id: terraform_docs      # listed in README, not configured`;

export function PreCommitDemo() {
  const [scenario, setScenario] = useState<Scenario>("clean");
  const [extended, setExtended] = useState(false);
  const [progress, setProgress] = useState<{ idx: number; statuses: Status[] } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hooks = HOOKS.filter((h) => extended || !h.extended);
  const sc = SCENARIOS[scenario];

  function commit() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const statuses: Status[] = [];
    hooks.forEach((h, i) => {
      // pre-commit runs every hook even after a failure
      const st: Status = sc.fail === h.id ? "Failed" : "Passed";
      statuses.push(st);
      timers.current.push(window.setTimeout(() => setProgress({ idx: i, statuses: statuses.slice(0, i + 1) }), 350 + i * 500));
    });
    setProgress({ idx: -1, statuses: [] });
  }

  const done = progress && progress.statuses.length === hooks.length;
  const anyFail = progress?.statuses.includes("Failed");

  return (
    <DemoFrame title="Commit-time gate replay" description="Replays the four hooks in KNIGHT's .pre-commit-config.yaml against different staged changes. Toggle the extended config to see the Checkov and terraform-docs hooks the README describes but the config does not yet contain.">
      <div className="mb-4 flex flex-wrap items-end gap-4">
        <div>
          <Label>Staged change</Label>
          <Segmented value={scenario} onChange={(v) => { setScenario(v); setProgress(null); }} options={(Object.keys(SCENARIOS) as Scenario[]).map((k) => ({ value: k, label: SCENARIOS[k].label }))} />
        </div>
        <div className="w-80 max-w-full">
          <Toggle checked={extended} onChange={(v) => { setExtended(v); setProgress(null); }} label="Extended config (README version)" hint="+ terraform_checkov, terraform_docs" />
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="min-w-0 space-y-3">
          {extended ? <CodeBlock code={EXTENDED_CFG} lang="yaml" title=".pre-commit-config.yaml (extended – demo)" /> : <CodeBlock code={repoFiles[".pre-commit-config.yaml"].content} lang="yaml" title=".pre-commit-config.yaml" badge={<SourceBadge kind="repo" path=".pre-commit-config.yaml" />} />}
          <button type="button" onClick={commit} className="inline-flex items-center gap-2 rounded-lg bg-[#fab040] px-3.5 py-2 text-sm font-semibold text-bg hover:brightness-110">
            <Play className="size-4" /> git commit -m &quot;update {sc.files[0].split("/").pop()}&quot;
          </button>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-lg border border-line bg-[#070a10] p-3 font-mono text-[12px] leading-[1.75]">
            <div className="text-ink-3">$ git commit (staged: {sc.files.join(", ")})</div>
            {hooks.map((h, i) => {
              const st = progress?.statuses[i];
              const running = progress && progress.idx + 1 === i && !st;
              return (
                <div key={h.id} className="flex">
                  <span className="text-ink-2">{h.label}</span>
                  <span className="flex-1 overflow-hidden text-ink-3/50 whitespace-nowrap">{".".repeat(80)}</span>
                  <span className={cn("shrink-0", st === "Passed" ? "text-[#6ee7a8]" : st === "Failed" ? "text-[#ff8a8a]" : "text-ink-3")}>{st ?? (running ? "…" : "")}</span>
                </div>
              );
            })}
            {done && anyFail && sc.detail && (
              <div className="mt-2 border-t border-line pt-2 text-ink-2">
                {sc.detail.map((d, i) => (
                  <div key={i}>{d || " "}</div>
                ))}
              </div>
            )}
          </div>
          {done && (
            <div className={cn("flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm", anyFail ? "border-critical/40 bg-critical/[0.06] text-ink-2" : "border-good/40 bg-good/[0.06] text-ink-2")}>
              <GitCommitHorizontal className={cn("mt-0.5 size-4 shrink-0", anyFail ? "text-[#ff8a8a]" : "text-[#53c556]")} />
              {anyFail ? (
                <span>
                  <b className="text-[#ff8a8a]">Commit rejected.</b> {scenario === "unformatted" ? "fmt already rewrote the file – git add it and commit again." : "Fix the issue and commit again."} Bypassing with <span className="font-mono">--no-verify</span> is possible, which is why CI should repeat these checks.
                </span>
              ) : (
                <span>
                  <b className="text-[#53c556]">Commit created.</b> Push to K_Test_2 to trigger both GitHub Actions pipelines.
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </DemoFrame>
  );
}
