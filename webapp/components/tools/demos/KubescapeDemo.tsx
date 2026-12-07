"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { CommandLine, DemoFrame, Label, PassFail, Segmented, Toggle } from "./shared";

type Setting = "privileged" | "runAsNonRoot" | "noEscalation" | "readOnlyFs" | "limits" | "noAutomount" | "dropCaps" | "readiness";

const SETTINGS: { id: Setting; label: string; secure: boolean }[] = [
  { id: "privileged", label: "privileged: true", secure: false },
  { id: "runAsNonRoot", label: "runAsNonRoot: true", secure: true },
  { id: "noEscalation", label: "allowPrivilegeEscalation: false", secure: true },
  { id: "readOnlyFs", label: "readOnlyRootFilesystem: true", secure: true },
  { id: "limits", label: "resources.limits (cpu/memory)", secure: true },
  { id: "noAutomount", label: "automountServiceAccountToken: false", secure: true },
  { id: "dropCaps", label: "capabilities.drop: [ALL]", secure: true },
  { id: "readiness", label: "readinessProbe", secure: true },
];

const CONTROLS: { id: string; name: string; sev: "High" | "Medium" | "Low"; weight: number; pass: (s: Record<Setting, boolean>) => boolean; frameworks: string[] }[] = [
  { id: "C-0057", name: "Privileged container", sev: "High", weight: 3, pass: (s) => !s.privileged, frameworks: ["nsa", "mitre", "cis"] },
  { id: "C-0009", name: "Resource limits", sev: "High", weight: 3, pass: (s) => s.limits, frameworks: ["nsa", "cis"] },
  { id: "C-0013", name: "Non-root containers", sev: "Medium", weight: 2, pass: (s) => s.runAsNonRoot, frameworks: ["nsa", "cis"] },
  { id: "C-0016", name: "Allow privilege escalation", sev: "Medium", weight: 2, pass: (s) => s.noEscalation && !s.privileged, frameworks: ["nsa", "mitre", "cis"] },
  { id: "C-0034", name: "Automatic mapping of service account", sev: "Medium", weight: 2, pass: (s) => s.noAutomount, frameworks: ["nsa", "mitre", "cis"] },
  { id: "C-0046", name: "Insecure capabilities", sev: "Medium", weight: 2, pass: (s) => s.dropCaps, frameworks: ["nsa", "cis"] },
  { id: "C-0017", name: "Immutable container filesystem", sev: "Low", weight: 1, pass: (s) => s.readOnlyFs, frameworks: ["nsa", "mitre"] },
  { id: "C-0018", name: "Configured readiness probe", sev: "Low", weight: 1, pass: (s) => s.readiness, frameworks: ["cis"] },
];

const INSECURE: Record<Setting, boolean> = { privileged: true, runAsNonRoot: false, noEscalation: false, readOnlyFs: false, limits: false, noAutomount: false, dropCaps: false, readiness: true };

export function KubescapeDemo() {
  const [s, setS] = useState<Record<Setting, boolean>>(INSECURE);
  const [fw, setFw] = useState<"nsa" | "mitre" | "cis">("nsa");
  const [threshold, setThreshold] = useState(80);

  const controls = CONTROLS.filter((c) => c.frameworks.includes(fw));
  const total = controls.reduce((a, c) => a + c.weight, 0);
  const got = controls.filter((c) => c.pass(s)).reduce((a, c) => a + c.weight, 0);
  const score = Math.round((got / total) * 10000) / 100;
  const ok = score >= threshold;

  const yaml = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: knight-api
spec:
  template:
    spec:${s.noAutomount ? "\n      automountServiceAccountToken: false" : ""}
      containers:
        - name: api
          image: knight-api:1.0${s.limits ? "\n          resources:\n            limits: { cpu: 500m, memory: 256Mi }\n            requests: { cpu: 100m, memory: 128Mi }" : ""}${s.readiness ? "\n          readinessProbe:\n            httpGet: { path: /healthz, port: 8080 }" : ""}
          securityContext:
            privileged: ${s.privileged}${s.runAsNonRoot ? "\n            runAsNonRoot: true" : ""}
            allowPrivilegeEscalation: ${!s.noEscalation}${s.readOnlyFs ? "\n            readOnlyRootFilesystem: true" : ""}${s.dropCaps ? "\n            capabilities:\n              drop: [ALL]" : ""}`;

  const R = 46;
  const C = 2 * Math.PI * R;

  return (
    <DemoFrame title="Manifest hardening score" description="Environment-specific: relevant once Terraform provisions AKS/EKS. Toggle securityContext and pod settings on a demonstration Deployment and watch the framework score move against the CI threshold.">
      <div className="mb-4 flex flex-wrap items-end gap-4">
        <div>
          <Label>Framework</Label>
          <Segmented value={fw} onChange={setFw} options={[{ value: "nsa", label: "NSA-CISA" }, { value: "mitre", label: "MITRE ATT&CK" }, { value: "cis", label: "CIS" }]} />
        </div>
        <div className="min-w-56">
          <Label>--compliance-threshold {threshold}%</Label>
          <input type="range" min={50} max={100} step={5} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="w-full accent-[var(--color-plan)]" aria-label="Compliance threshold" />
        </div>
        <button type="button" onClick={() => setS(Object.fromEntries(SETTINGS.map((x) => [x.id, x.secure])) as Record<Setting, boolean>)} className="rounded-md border border-line px-2.5 py-1.5 text-xs text-ink-2 hover:text-ink">
          Apply all hardening
        </button>
        <button type="button" onClick={() => setS(INSECURE)} className="rounded-md border border-line px-2.5 py-1.5 text-xs text-ink-2 hover:text-ink">
          Reset
        </button>
      </div>
      <div className="grid gap-5 xl:grid-cols-[260px_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          {SETTINGS.map((x) => (
            <Toggle key={x.id} checked={s[x.id]} onChange={(v) => setS((p) => ({ ...p, [x.id]: v }))} label={<span className="font-mono text-[11.5px]">{x.label}</span>} tone={x.secure ? "deploy" : "security"} />
          ))}
        </div>
        <CodeBlock code={yaml} lang="yaml" title="k8s/deployment.yaml (demo)" maxHeight="30rem" />
        <div className="min-w-0 space-y-3">
          <CommandLine command={`kubescape scan framework ${fw} k8s/ --compliance-threshold ${threshold}`} />
          <div className="flex items-center gap-4 rounded-lg border border-line bg-bg/40 p-3">
            <svg viewBox="0 0 110 110" className="size-28 shrink-0" role="img" aria-label={`Compliance score ${score}%`}>
              <circle cx="55" cy="55" r={R} fill="none" stroke="#2f3a50" strokeWidth="9" />
              <motion.circle cx="55" cy="55" r={R} fill="none" stroke={ok ? "var(--color-good)" : "var(--color-critical)"} strokeWidth="9" strokeLinecap="round" strokeDasharray={C} animate={{ strokeDashoffset: C * (1 - score / 100) }} transition={{ duration: 0.5 }} transform="rotate(-90 55 55)" />
              <text x="55" y="58" textAnchor="middle" fontSize="18" fontWeight="600" fill="#e6eaf2">
                {Math.round(score)}%
              </text>
            </svg>
            <div>
              <div className={cn("text-lg font-semibold", ok ? "text-[#53c556]" : "text-[#ff8a8a]")}>{ok ? "✓ PASS" : "✗ FAIL"}</div>
              <div className="text-xs text-ink-2">
                Compliance score {score}% vs threshold {threshold}%
              </div>
              <div className="mt-1 text-xs text-ink-3">{ok ? "Manifests may be deployed." : "Pipeline stops before kubectl apply / helm upgrade."}</div>
            </div>
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
            {controls.map((c) => (
              <li key={c.id} className="flex items-center gap-2 bg-bg/30 px-3 py-1.5 text-[12.5px]">
                <span className="w-14 font-mono text-[11px] text-ink-3">{c.id}</span>
                <span className="flex-1 text-ink-2">{c.name}</span>
                <span className="text-[10.5px] text-ink-3">{c.sev}</span>
                <PassFail pass={c.pass(s)} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </DemoFrame>
  );
}
