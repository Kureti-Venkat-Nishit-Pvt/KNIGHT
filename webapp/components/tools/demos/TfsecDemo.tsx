"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { CommandLine, DemoFrame, Label, Segmented, SevBadge, Toggle, type Sev } from "./shared";
import { CodeBlock } from "@/components/ui/CodeBlock";

const RULES: { id: string; sev: Sev; desc: string; line: number; ignorable?: "logging" | "cmk" }[] = [
  { id: "aws-s3-enable-bucket-encryption", sev: "HIGH", desc: "Bucket encryption enabled", line: 37 },
  { id: "aws-s3-enable-versioning", sev: "MEDIUM", desc: "Bucket versioning enabled", line: 28 },
  { id: "aws-s3-block-public-acls", sev: "HIGH", desc: "Public ACLs blocked", line: 50 },
  { id: "aws-s3-block-public-policy", sev: "HIGH", desc: "Public policies blocked", line: 51 },
  { id: "aws-s3-ignore-public-acls", sev: "HIGH", desc: "Public ACLs ignored", line: 52 },
  { id: "aws-s3-no-public-buckets", sev: "HIGH", desc: "Public buckets restricted", line: 53 },
  { id: "aws-s3-specify-public-access-block", sev: "LOW", desc: "Public access block specified", line: 47 },
  { id: "aws-s3-enable-bucket-logging", sev: "MEDIUM", desc: "Bucket does not have logging enabled", line: 17, ignorable: "logging" },
  { id: "aws-s3-encryption-customer-key", sev: "HIGH", desc: "Bucket does not encrypt data with a customer managed key", line: 37, ignorable: "cmk" },
];

const SEV_ORDER: Sev[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export function TfsecDemo() {
  const [ignoreLogging, setIgnoreLogging] = useState(true);
  const [ignoreCmk, setIgnoreCmk] = useState(true);
  const [minSev, setMinSev] = useState<Sev>("LOW");
  const [includeIgnored, setIncludeIgnored] = useState(false);

  const results = useMemo(() => {
    return RULES.map((r) => {
      const failing = !!r.ignorable; // only the two accepted risks actually fail on KNIGHT code
      const ignored = (r.ignorable === "logging" && ignoreLogging) || (r.ignorable === "cmk" && ignoreCmk);
      return { ...r, status: !failing ? "passed" : ignored ? "ignored" : "failed" } as const;
    });
  }, [ignoreLogging, ignoreCmk]);

  const meetsSev = (s: Sev) => SEV_ORDER.indexOf(s) >= SEV_ORDER.indexOf(minSev);
  const failed = results.filter((r) => r.status === "failed" && meetsSev(r.sev));
  const ignored = results.filter((r) => r.status === "ignored");
  const passed = results.filter((r) => r.status === "passed");
  const visible = results.filter((r) => r.status === "failed" ? meetsSev(r.sev) : r.status === "ignored" ? includeIgnored : false);

  const snippet = `${ignoreLogging ? "# tfsec:ignore:aws-s3-enable-bucket-logging Access logging omitted: demo bucket, no log target provisioned.\n" : ""}resource "aws_s3_bucket" "app_storage" {
  bucket = "\${var.project}-raw-\${var.environment}-storage"
  ...
}

${ignoreCmk ? "# tfsec:ignore:aws-s3-encryption-customer-key AES256 (SSE-S3) is sufficient for this demo; no CMK required.\n" : ""}resource "aws_s3_bucket_server_side_encryption_configuration" "app_storage" {
  bucket = aws_s3_bucket.app_storage.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}`;

  const cmd = `tfsec terraform/stage${minSev !== "LOW" ? ` --minimum-severity ${minSev}` : ""}${includeIgnored ? " --include-ignored" : ""}`;

  return (
    <DemoFrame title="Inline-ignore editor" description="KNIGHT's main.tf carries two tfsec:ignore comments that document accepted risks. Remove them, raise the minimum severity, or reveal ignored results – the scan output updates the way it would on a commit.">
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="space-y-3">
          <Label>Annotations in terraform/stage/main.tf</Label>
          <Toggle checked={ignoreLogging} onChange={setIgnoreLogging} label={<span className="font-mono text-[12px]">tfsec:ignore:aws-s3-enable-bucket-logging</span>} hint="Access logging omitted: demo bucket, no log target provisioned." tone="security" />
          <Toggle checked={ignoreCmk} onChange={setIgnoreCmk} label={<span className="font-mono text-[12px]">tfsec:ignore:aws-s3-encryption-customer-key</span>} hint="AES256 (SSE-S3) is sufficient for this demo; no CMK required." tone="security" />
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <Label>--minimum-severity</Label>
              <Segmented value={minSev} onChange={setMinSev} options={SEV_ORDER.map((s) => ({ value: s, label: s }))} />
            </div>
            <div className="pt-5">
              <label className="flex items-center gap-2 text-[13px] text-ink-2">
                <input type="checkbox" checked={includeIgnored} onChange={(e) => setIncludeIgnored(e.target.checked)} className="accent-[var(--color-plan)]" /> --include-ignored
              </label>
            </div>
          </div>
          <CodeBlock code={snippet} lang="hcl" title="terraform/stage/main.tf (excerpt)" maxHeight="20rem" />
        </div>

        <div className="min-w-0 space-y-3">
          <CommandLine command={cmd} />
          <div className="rounded-lg border border-line bg-[#070a10] p-3 font-mono text-[12px] leading-relaxed">
            <div className="mb-2 text-ink-3">results</div>
            <div className="grid grid-cols-[110px_1fr] gap-y-0.5 text-ink-2">
              <span>passed</span>
              <span className="text-[#6ee7a8]">{passed.length}</span>
              <span>ignored</span>
              <span>{ignored.length}</span>
              {SEV_ORDER.slice().reverse().map((s) => (
                <span key={s} className="contents">
                  <span>{s.toLowerCase()}</span>
                  <span className={cn(failed.some((f) => f.sev === s) && "text-[#ff8a8a]")}>{failed.filter((f) => f.sev === s).length}</span>
                </span>
              ))}
            </div>
            <div className={cn("mt-3 font-semibold", failed.length ? "text-[#ff8a8a]" : "text-[#6ee7a8]")}>{failed.length ? `${failed.length} potential problem(s) detected.` : "No problems detected!"}</div>
          </div>
          <ul className="space-y-2">
            {visible.map((r, i) => (
              <li key={r.id} className={cn("rounded-lg border p-3", r.status === "failed" ? "border-critical/40 bg-critical/[0.05]" : "border-line bg-bg/40 opacity-75")}>
                <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                  <span className="font-mono text-ink-3">Result #{i + 1}</span>
                  <SevBadge sev={r.sev} />
                  <span className="text-ink">{r.desc}</span>
                  {r.status === "ignored" && <span className="ml-auto font-mono text-[10px] text-ink-3">[ignored]</span>}
                </div>
                <div className="mt-1 font-mono text-[11.5px] text-ink-3">
                  {r.id} · main.tf:{r.line}
                </div>
              </li>
            ))}
            {visible.length === 0 && <li className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-ink-3">Nothing to show – {passed.length} checks passed.</li>}
          </ul>
        </div>
      </div>
    </DemoFrame>
  );
}
