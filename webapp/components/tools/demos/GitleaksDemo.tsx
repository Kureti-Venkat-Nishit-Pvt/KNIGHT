"use client";

import { AnimatePresence, motion } from "framer-motion";
import { KeyRound, ScanSearch } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CommandLine, DemoFrame, Label, Segmented } from "./shared";

// AWS's public documentation example key, assembled at runtime so this source
// file never contains a credential-shaped literal that scanners would flag.
const FAKE_KEY = ["AKIA", "IOSFODNN7", "EXAMPLE"].join("");

type Variant = "hardcoded" | "env" | "fixture";
type Mode = "protect" | "detect" | "nogit";

const FILES: Record<Variant, { path: string; lines: string[]; leakLine: number | null; allowlisted?: boolean }> = {
  hardcoded: {
    path: "terraform/stage/provider.tf",
    lines: ['provider "aws" {', '  region     = var.aws_region', `  access_key = "${FAKE_KEY}"`, "  secret_key = var.secret_key", "}"],
    leakLine: 3,
  },
  env: {
    path: "terraform/stage/provider.tf",
    lines: ['provider "aws" {', "  region = var.aws_region", "  # credentials come from AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY", "  # (GitHub secrets) or – better – an OIDC role", "}"],
    leakLine: null,
  },
  fixture: {
    path: "tests/fixtures/provider_example.tf",
    lines: ['provider "aws" {', `  access_key = "${FAKE_KEY}"  # documentation example key`, "}"],
    leakLine: 2,
    allowlisted: true,
  },
};

const MODE_CMD: Record<Mode, string> = {
  protect: "gitleaks protect --staged -v",
  detect: "gitleaks detect --source . -v",
  nogit: "gitleaks detect --no-git --source terraform/ -v",
};

export function GitleaksDemo() {
  const [variant, setVariant] = useState<Variant>("hardcoded");
  const [mode, setMode] = useState<Mode>("protect");
  const [redact, setRedact] = useState(true);
  const [scanned, setScanned] = useState(false);
  const [scanning, setScanning] = useState(false);
  const file = FILES[variant];
  const finding = file.leakLine !== null && !file.allowlisted;
  const cmd = `${MODE_CMD[mode]}${redact ? " --redact" : ""}`;

  function scan() {
    setScanned(false);
    setScanning(true);
    window.setTimeout(() => {
      setScanning(false);
      setScanned(true);
    }, 900);
  }

  const secret = redact ? "REDACTED" : FAKE_KEY;
  const lineText = (l: string) => (redact && scanned && l.includes(FAKE_KEY) ? l.replace(FAKE_KEY, "REDACTED") : l);

  return (
    <DemoFrame title="Commit inspector" description="Pick what the developer is about to commit, choose how Gitleaks runs, and scan. The key shown is AWS's public documentation example (…EXAMPLE), not a real credential.">
      <div className="mb-4 flex flex-wrap gap-4">
        <div>
          <Label>Staged change</Label>
          <Segmented
            value={variant}
            onChange={(v) => {
              setVariant(v);
              setScanned(false);
            }}
            options={[
              { value: "hardcoded", label: "Hardcoded key" },
              { value: "env", label: "Env / OIDC" },
              { value: "fixture", label: "Allowlisted fixture" },
            ]}
          />
        </div>
        <div>
          <Label>Scan mode</Label>
          <Segmented
            value={mode}
            onChange={(v) => {
              setMode(v);
              setScanned(false);
            }}
            options={[
              { value: "protect", label: "protect --staged" },
              { value: "detect", label: "detect (history)" },
              { value: "nogit", label: "--no-git" },
            ]}
          />
        </div>
        <label className="flex items-center gap-2 self-end pb-1.5 text-[13px] text-ink-2">
          <input type="checkbox" checked={redact} onChange={(e) => setRedact(e.target.checked)} className="accent-[var(--color-plan)]" /> --redact
        </label>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="min-w-0">
          <div className="overflow-hidden rounded-lg border border-line bg-[#0b1019]">
            <div className="flex items-center gap-2 border-b border-line bg-panel-2/70 px-3 py-1.5 font-mono text-xs text-ink-2">
              <span className="text-deploy">+</span> {file.path}
              <span className="ml-auto text-ink-3">staged</span>
            </div>
            <pre className="overflow-x-auto py-2 font-mono text-[12.5px] leading-[1.7]">
              {file.lines.map((l, i) => {
                const hit = scanned && file.leakLine === i + 1;
                return (
                  <div key={i} className={cn("flex px-3 transition-colors", hit && (file.allowlisted ? "bg-warn/10" : "bg-critical/15 shadow-[inset_3px_0_0_var(--color-critical)]"))}>
                    <span className="mr-3 w-5 text-right text-ink-3/60 select-none">{i + 1}</span>
                    <span className="mr-2 text-deploy select-none">+</span>
                    <span className="whitespace-pre text-ink">{lineText(l)}</span>
                  </div>
                );
              })}
            </pre>
          </div>
          {variant === "fixture" && (
            <pre className="mt-3 rounded-lg border border-line bg-bg/50 p-3 font-mono text-[11.5px] text-ink-2">{`# .gitleaks.toml
[extend]
useDefault = true

[allowlist]
paths = ['''tests/fixtures/.*''']`}</pre>
          )}
          <button type="button" onClick={scan} disabled={scanning} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-security px-3.5 py-2 text-sm font-semibold text-bg transition hover:brightness-110 disabled:opacity-60">
            <ScanSearch className={cn("size-4", scanning && "animate-spin")} /> {scanning ? "Scanning…" : "Run Gitleaks"}
          </button>
        </div>

        <div className="min-w-0 space-y-3">
          <CommandLine command={cmd} />
          <AnimatePresence mode="wait">
            {scanned ? (
              <motion.div key="r" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
                {finding ? (
                  <div className="rounded-lg border border-critical/40 bg-critical/[0.06] p-3 font-mono text-[12px] leading-relaxed text-ink-2">
                    <div className="mb-2 flex items-center gap-2 font-sans text-sm font-semibold text-[#ff8a8a]">
                      <KeyRound className="size-4" /> Secret detected – {mode === "protect" ? "commit blocked" : "pipeline fails"}
                    </div>
                    <div>Finding:     access_key = &quot;{secret}&quot;</div>
                    <div>Secret:      {secret}</div>
                    <div>RuleID:      aws-access-token</div>
                    <div>Entropy:     3.684</div>
                    <div>File:        {file.path}</div>
                    <div>Line:        {file.leakLine}</div>
                    {mode === "detect" && <div>Commit:      4f2c9e1</div>}
                    <div className="mt-2 text-warn">WRN leaks found: 1</div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-good/40 bg-good/[0.06] p-3 font-mono text-[12px] text-ink-2">
                    <div>INF {mode === "detect" ? "41 commits scanned." : mode === "protect" ? "1 staged file scanned." : "scanned ~2 KB"}</div>
                    {file.allowlisted && <div className="text-warn">INF 1 finding suppressed by allowlist (tests/fixtures/.*)</div>}
                    <div className="mt-1 text-[#6ee7a8]">INF no leaks found</div>
                  </div>
                )}
                {finding && (
                  <ol className="list-decimal space-y-1 rounded-lg border border-line bg-bg/40 py-3 pr-3 pl-8 text-[13px] text-ink-2">
                    <li>Deactivate and rotate the key in IAM – assume it is compromised.</li>
                    <li>Remove it from the file; if already pushed, purge history (git filter-repo).</li>
                    <li>Use GitHub secrets – KNIGHT&apos;s workflows already read ${"{{ secrets.AWS_* }}"} – or move to OIDC.</li>
                  </ol>
                )}
              </motion.div>
            ) : (
              <motion.p key="i" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-ink-3">
                {scanning ? "Applying 160+ rules and entropy checks…" : "Run the scan to see the result."}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </DemoFrame>
  );
}
