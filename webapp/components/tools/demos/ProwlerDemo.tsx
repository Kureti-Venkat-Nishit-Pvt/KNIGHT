"use client";

import { CircleCheck, CircleX } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/utils";
import { CommandLine, DemoFrame, Label, Segmented, SevBadge } from "./shared";

type Provider = "aws" | "azure";
interface Finding {
  check: string;
  service: string;
  status: "PASS" | "FAIL";
  sev: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  resource: string;
  note?: string;
}

const FINDINGS: Record<Provider, Finding[]> = {
  aws: [
    { check: "s3_bucket_default_encryption", service: "s3", status: "PASS", sev: "MEDIUM", resource: "knight-raw-stage-storage" },
    { check: "s3_bucket_level_public_access_block", service: "s3", status: "PASS", sev: "HIGH", resource: "knight-raw-stage-storage" },
    { check: "s3_bucket_object_versioning", service: "s3", status: "PASS", sev: "MEDIUM", resource: "knight-raw-stage-storage" },
    { check: "s3_bucket_server_access_logging_enabled", service: "s3", status: "FAIL", sev: "MEDIUM", resource: "knight-raw-stage-storage", note: "Accepted demo risk (tfsec:ignore in repo)" },
    { check: "s3_bucket_secure_transport_policy", service: "s3", status: "FAIL", sev: "MEDIUM", resource: "knight-raw-stage-storage", note: "No TLS-only bucket policy declared in Terraform" },
    { check: "s3_bucket_kms_encryption", service: "s3", status: "FAIL", sev: "LOW", resource: "knight-raw-stage-storage", note: "SSE-S3 (AES256) instead of KMS" },
    { check: "iam_root_mfa_enabled", service: "iam", status: "FAIL", sev: "CRITICAL", resource: "<root account>", note: "Account-level – outside this repo" },
    { check: "iam_rotate_access_key_90_days", service: "iam", status: "FAIL", sev: "MEDIUM", resource: "KNIGHT CI user", note: "Static CI keys – OIDC removes them" },
    { check: "iam_no_root_access_key", service: "iam", status: "PASS", sev: "CRITICAL", resource: "<root account>" },
    { check: "iam_user_mfa_enabled_console_access", service: "iam", status: "PASS", sev: "HIGH", resource: "all users" },
    { check: "cloudtrail_multi_region_enabled", service: "cloudtrail", status: "FAIL", sev: "HIGH", resource: "us-east-1" },
    { check: "cloudtrail_log_file_validation_enabled", service: "cloudtrail", status: "PASS", sev: "MEDIUM", resource: "org-trail" },
    { check: "dynamodb_tables_pitr_enabled", service: "dynamodb", status: "FAIL", sev: "MEDIUM", resource: "knight-tf-locks-stage" },
    { check: "dynamodb_tables_kms_cmk_encryption_enabled", service: "dynamodb", status: "FAIL", sev: "LOW", resource: "knight-terragrunt-locks" },
  ],
  azure: [
    { check: "storage_ensure_minimum_tls_version_12", service: "storage", status: "PASS", sev: "MEDIUM", resource: "knightstagesa" },
    { check: "storage_secure_transfer_required_is_enabled", service: "storage", status: "PASS", sev: "MEDIUM", resource: "knightstagesa" },
    { check: "storage_default_network_access_rule_is_denied", service: "storage", status: "FAIL", sev: "MEDIUM", resource: "knightstagesa" },
    { check: "defender_ensure_defender_for_storage_is_on", service: "defender", status: "FAIL", sev: "HIGH", resource: "subscription" },
    { check: "keyvault_rbac_enabled", service: "keyvault", status: "PASS", sev: "MEDIUM", resource: "knight-kv" },
    { check: "network_ssh_internet_access_restricted", service: "network", status: "FAIL", sev: "HIGH", resource: "knight-nsg" },
  ],
};

export function ProwlerDemo() {
  const [provider, setProvider] = useState<Provider>("aws");
  const [service, setService] = useState<string>("all");
  const [status, setStatus] = useState<"all" | "FAIL" | "PASS">("all");

  const all = FINDINGS[provider];
  const services = [...new Set(all.map((f) => f.service))];
  const shown = all.filter((f) => (service === "all" || f.service === service) && (status === "all" || f.status === status));
  const chartData = services.map((s) => ({ service: s, Pass: all.filter((f) => f.service === s && f.status === "PASS").length, Fail: all.filter((f) => f.service === s && f.status === "FAIL").length }));
  const pass = all.filter((f) => f.status === "PASS").length;
  const pct = Math.round((pass / all.length) * 1000) / 10;

  const cmd = `prowler ${provider}${provider === "azure" ? " --az-cli-auth" : ""}${service !== "all" ? ` --services ${service}` : ""}${status === "FAIL" ? " --status FAIL" : status === "PASS" ? " --status PASS" : ""}`;

  return (
    <DemoFrame title="Cloud posture report" description="Prowler audits what is actually deployed. The AWS report models KNIGHT's buckets and lock tables plus account-level controls that no Terraform in this repo manages; the Azure tab is a demonstration (no Azure code in K_Test_2).">
      <div className="mb-4 flex flex-wrap gap-4">
        <div>
          <Label>Provider</Label>
          <Segmented value={provider} onChange={(v) => { setProvider(v); setService("all"); }} options={[{ value: "aws", label: "aws" }, { value: "azure", label: "azure (demo)" }]} />
        </div>
        <div>
          <Label>--services</Label>
          <Segmented value={service} onChange={setService} options={[{ value: "all", label: "all" }, ...services.map((s) => ({ value: s, label: s }))]} />
        </div>
        <div>
          <Label>--status</Label>
          <Segmented value={status} onChange={setStatus} options={[{ value: "all", label: "all" }, { value: "FAIL", label: "FAIL" }, { value: "PASS", label: "PASS" }]} />
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-3">
          <div className="flex items-baseline gap-3">
            <div className="text-4xl font-semibold text-ink">{pct}%</div>
            <div className="text-sm text-ink-2">
              of {all.length} checks pass · {all.length - pass} fail
            </div>
          </div>
          <div className="rounded-lg border border-line bg-bg/40 p-3">
            <div className="mb-2 flex items-center justify-between text-xs text-ink-3">
              <span>Findings by service</span>
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1"><CircleCheck className="size-3.5" style={{ color: "var(--color-good)" }} /> Pass</span>
                <span className="flex items-center gap-1"><CircleX className="size-3.5" style={{ color: "var(--color-critical)" }} /> Fail</span>
              </span>
            </div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }} barCategoryGap={10}>
                  <CartesianGrid horizontal={false} stroke="#303030" strokeDasharray="0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: "#9c9c9c", fontSize: 11 }} axisLine={{ stroke: "#474747" }} tickLine={false} />
                  <YAxis type="category" dataKey="service" tick={{ fill: "#a3adbf", fontSize: 11 }} width={78} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} contentStyle={{ background: "#161d2b", border: "1px solid #2f3a50", borderRadius: 8, fontSize: 12 }} labelStyle={{ color: "#e6eaf2" }} itemStyle={{ color: "#e6eaf2" }} />
                  <Bar dataKey="Pass" stackId="a" fill="#0aac23" stroke="#111722" strokeWidth={2} radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Fail" stackId="a" fill="#dc3c3d" stroke="#111722" strokeWidth={2} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <CommandLine command={cmd} />
          <ul className="max-h-[22rem] space-y-1.5 overflow-y-auto">
            {shown.map((f) => (
              <li key={f.check} className={cn("rounded-lg border px-3 py-2", f.status === "FAIL" ? "border-critical/30 bg-critical/[0.04]" : "border-line bg-bg/30")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("inline-flex items-center gap-1 font-mono text-[11px] font-semibold", f.status === "PASS" ? "text-[#53c556]" : "text-[#ff8a8a]")}>
                    {f.status === "PASS" ? <CircleCheck className="size-3.5" /> : <CircleX className="size-3.5" />} {f.status}
                  </span>
                  <span className="font-mono text-[12px] text-ink">{f.check}</span>
                  <span className="ml-auto">
                    <SevBadge sev={f.sev} />
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-ink-3">
                  {f.resource}
                  {f.note ? <span className="font-sans"> · {f.note}</span> : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </DemoFrame>
  );
}
