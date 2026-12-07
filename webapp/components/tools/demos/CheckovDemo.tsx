"use client";

import { useMemo, useState } from "react";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { CommandLine, DemoFrame, Label, PassFail, Toggle } from "./shared";

type Feature = "versioning" | "sse" | "pab" | "logging" | "kms" | "lifecycle" | "replication" | "events";

const FEATURES: { id: Feature; label: string; hint: string; inRepo: boolean }[] = [
  { id: "versioning", label: "aws_s3_bucket_versioning", hint: "status = Enabled", inRepo: true },
  { id: "sse", label: "SSE configuration (AES256)", hint: "server_side_encryption_configuration", inRepo: true },
  { id: "pab", label: "aws_s3_bucket_public_access_block", hint: "all four flags = true", inRepo: true },
  { id: "logging", label: "aws_s3_bucket_logging", hint: "access logs to a log bucket", inRepo: false },
  { id: "kms", label: "SSE-KMS (customer managed key)", hint: "sse_algorithm = aws:kms", inRepo: false },
  { id: "lifecycle", label: "aws_s3_bucket_lifecycle_configuration", hint: "expire / transition rules", inRepo: false },
  { id: "replication", label: "Cross-region replication", hint: "aws_s3_bucket_replication_configuration", inRepo: false },
  { id: "events", label: "Event notifications", hint: "aws_s3_bucket_notification", inRepo: false },
];

const CHECKS: { id: string; title: string; passes: (f: Record<Feature, boolean>) => boolean }[] = [
  { id: "CKV_AWS_21", title: "Ensure all data stored in the S3 bucket have versioning enabled", passes: (f) => f.versioning },
  { id: "CKV_AWS_19", title: "Ensure all data stored in the S3 bucket is securely encrypted at rest", passes: (f) => f.sse || f.kms },
  { id: "CKV2_AWS_6", title: "Ensure that S3 bucket has a Public Access block", passes: (f) => f.pab },
  { id: "CKV_AWS_53", title: "Ensure S3 bucket has block public ACLS enabled", passes: (f) => f.pab },
  { id: "CKV_AWS_54", title: "Ensure S3 bucket has block public policy enabled", passes: (f) => f.pab },
  { id: "CKV_AWS_55", title: "Ensure S3 bucket has ignore public ACLs enabled", passes: (f) => f.pab },
  { id: "CKV_AWS_56", title: "Ensure S3 bucket has 'restrict_public_buckets' enabled", passes: (f) => f.pab },
  { id: "CKV_AWS_18", title: "Ensure the S3 bucket has access logging enabled", passes: (f) => f.logging },
  { id: "CKV_AWS_145", title: "Ensure that S3 buckets are encrypted with KMS by default", passes: (f) => f.kms },
  { id: "CKV2_AWS_61", title: "Ensure that an S3 bucket has a lifecycle configuration", passes: (f) => f.lifecycle },
  { id: "CKV_AWS_144", title: "Ensure that S3 bucket has cross-region replication enabled", passes: (f) => f.replication },
  { id: "CKV2_AWS_62", title: "Ensure S3 buckets should have event notifications enabled", passes: (f) => f.events },
];

function hcl(f: Record<Feature, boolean>) {
  const blocks = [
    `resource "aws_s3_bucket" "app_storage" {\n  bucket = "\${var.project}-raw-\${var.environment}-storage"\n}`,
  ];
  if (f.versioning) blocks.push(`resource "aws_s3_bucket_versioning" "app_storage" {\n  bucket = aws_s3_bucket.app_storage.id\n  versioning_configuration { status = "Enabled" }\n}`);
  if (f.sse || f.kms)
    blocks.push(
      `resource "aws_s3_bucket_server_side_encryption_configuration" "app_storage" {\n  bucket = aws_s3_bucket.app_storage.id\n  rule {\n    apply_server_side_encryption_by_default {\n      sse_algorithm = "${f.kms ? "aws:kms" : "AES256"}"${f.kms ? "\n      kms_master_key_id = aws_kms_key.s3.arn" : ""}\n    }\n  }\n}`,
    );
  if (f.pab) blocks.push(`resource "aws_s3_bucket_public_access_block" "app_storage" {\n  bucket                  = aws_s3_bucket.app_storage.id\n  block_public_acls       = true\n  block_public_policy     = true\n  ignore_public_acls      = true\n  restrict_public_buckets = true\n}`);
  if (f.logging) blocks.push(`resource "aws_s3_bucket_logging" "app_storage" {\n  bucket        = aws_s3_bucket.app_storage.id\n  target_bucket = aws_s3_bucket.logs.id\n  target_prefix = "s3/"\n}`);
  if (f.lifecycle) blocks.push(`resource "aws_s3_bucket_lifecycle_configuration" "app_storage" {\n  bucket = aws_s3_bucket.app_storage.id\n  rule {\n    id     = "expire-noncurrent"\n    status = "Enabled"\n    noncurrent_version_expiration { noncurrent_days = 30 }\n  }\n}`);
  if (f.replication) blocks.push(`resource "aws_s3_bucket_replication_configuration" "app_storage" { ... }`);
  if (f.events) blocks.push(`resource "aws_s3_bucket_notification" "app_storage" { ... }`);
  return blocks.join("\n\n");
}

export function CheckovDemo() {
  const [features, setFeatures] = useState<Record<Feature, boolean>>(() => Object.fromEntries(FEATURES.map((f) => [f.id, f.inRepo])) as Record<Feature, boolean>);
  const [skips, setSkips] = useState<string[]>([]);

  const results = useMemo(() => CHECKS.map((c) => ({ ...c, skipped: skips.includes(c.id), pass: c.passes(features) })), [features, skips]);
  const passed = results.filter((r) => !r.skipped && r.pass).length;
  const failed = results.filter((r) => !r.skipped && !r.pass).length;
  const skipped = results.filter((r) => r.skipped).length;
  const command = `checkov -d terraform/stage --framework terraform --compact${skips.length ? ` --skip-check ${skips.join(",")}` : ""}`;
  const isRepoState = FEATURES.every((f) => features[f.id] === f.inRepo);

  return (
    <DemoFrame title="Bucket hardening lab" description="Start from KNIGHT's real S3 configuration (versioning, SSE and public-access-block on). Toggle resources and see which Checkov policies pass, or suppress a check the way the repo uses tfsec:ignore.">
      <div className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-2">
          <Label>Resource configuration</Label>
          {FEATURES.map((f) => (
            <Toggle key={f.id} checked={features[f.id]} onChange={(v) => setFeatures((s) => ({ ...s, [f.id]: v }))} label={<span className="font-mono text-[12px]">{f.label}</span>} hint={`${f.hint}${f.inRepo ? " · in repo" : ""}`} tone="deploy" />
          ))}
          <button type="button" onClick={() => { setFeatures(Object.fromEntries(FEATURES.map((f) => [f.id, f.inRepo])) as Record<Feature, boolean>); setSkips([]); }} disabled={isRepoState && !skips.length} className="w-full rounded-md border border-line py-1.5 text-xs text-ink-2 hover:text-ink disabled:opacity-40">
            Reset to repository state
          </button>
        </div>

        <div className="min-w-0 space-y-4">
          <CommandLine command={command} />
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Passed" value={passed} cls="text-[#53c556]" />
            <Stat label="Failed" value={failed} cls="text-[#ff8a8a]" />
            <Stat label="Skipped" value={skipped} cls="text-ink-2" />
          </div>
          <div className="overflow-hidden rounded-lg border border-line">
            <table className="w-full text-[12.5px]">
              <thead className="bg-panel-2 text-left text-[11px] text-ink-3">
                <tr>
                  <th className="px-3 py-2 font-medium">Check</th>
                  <th className="px-3 py-2 font-medium">Policy</th>
                  <th className="px-3 py-2 font-medium">Result</th>
                  <th className="px-3 py-2 text-right font-medium">Skip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {results.map((r) => (
                  <tr key={r.id} className="bg-bg/30">
                    <td className="px-3 py-1.5 font-mono text-[11.5px] whitespace-nowrap text-ink">{r.id}</td>
                    <td className="px-3 py-1.5 text-ink-2">{r.title}</td>
                    <td className="px-3 py-1.5">{r.skipped ? <span className="font-mono text-[10px] text-ink-3">SKIPPED</span> : <PassFail pass={r.pass} />}</td>
                    <td className="px-3 py-1.5 text-right">
                      <input type="checkbox" aria-label={`Skip ${r.id}`} checked={r.skipped} onChange={(e) => setSkips((s) => (e.target.checked ? [...s, r.id] : s.filter((x) => x !== r.id)))} className="accent-[var(--color-plan)]" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <CodeBlock code={hcl(features)} lang="hcl" title="generated main.tf (resources only)" maxHeight="16rem" />
        </div>
      </div>
    </DemoFrame>
  );
}

function Stat({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className="rounded-lg border border-line bg-bg/40 py-2">
      <div className={`text-2xl font-semibold ${cls}`}>{value}</div>
      <div className="text-[11px] text-ink-3">{label}</div>
    </div>
  );
}
