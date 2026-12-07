"use client";

import { Play } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { CommandLine, DemoFrame, Label, Segmented } from "./shared";

interface PlanInput {
  name: string;
  bucket: string;
  region: string;
  tags: Record<string, string>;
  encryption: boolean;
}

const INPUTS: Record<"knight" | "modified", PlanInput> = {
  knight: { name: "KNIGHT stage plan (repo values)", bucket: "knight-raw-stage-storage", region: "us-east-1", tags: { Project: "knight", Environment: "stage", ManagedBy: "terraform" }, encryption: true },
  modified: { name: "Modified plan (demo)", bucket: "MyTeamBucket", region: "eu-west-1", tags: { Project: "knight" }, encryption: false },
};

type PolicyId = "tags" | "owner" | "region" | "encryption" | "naming";

const POLICIES: { id: PolicyId; title: string; rego: string; check: (p: PlanInput) => string[] }[] = [
  {
    id: "tags",
    title: "Required KNIGHT tags",
    rego: `required_tags := {"Project", "Environment", "ManagedBy"}

deny contains msg if {
  rc := input.resource_changes[_]
  rc.type == "aws_s3_bucket"
  missing := required_tags - {k | rc.change.after.tags[k]}
  count(missing) > 0
  msg := sprintf("%s: missing tags %v", [rc.address, missing])
}`,
    check: (p) => {
      const missing = ["Project", "Environment", "ManagedBy"].filter((t) => !p.tags[t]);
      return missing.length ? [`aws_s3_bucket.app_storage: missing tags {${missing.map((m) => `"${m}"`).join(", ")}}`] : [];
    },
  },
  {
    id: "owner",
    title: "Owner tag (org policy)",
    rego: `deny contains msg if {
  rc := input.resource_changes[_]
  rc.type == "aws_s3_bucket"
  not rc.change.after.tags.Owner
  msg := sprintf("%s: missing required tag 'Owner'", [rc.address])
}`,
    check: (p) => (p.tags.Owner ? [] : ["aws_s3_bucket.app_storage: missing required tag 'Owner'"]),
  },
  {
    id: "region",
    title: "Allowed regions",
    rego: `allowed_regions := {"us-east-1"}

deny contains msg if {
  region := input.configuration.provider_config.aws.expressions.region.constant_value
  not allowed_regions[region]
  msg := sprintf("region %q is not allowed", [region])
}`,
    check: (p) => (p.region === "us-east-1" ? [] : [`region "${p.region}" is not allowed`]),
  },
  {
    id: "encryption",
    title: "Encryption required",
    rego: `deny contains msg if {
  rc := input.resource_changes[_]
  rc.type == "aws_s3_bucket"
  not encrypted(rc.name)
  msg := sprintf("%s: no server-side encryption configuration", [rc.address])
}

encrypted(name) if {
  some rc in input.resource_changes
  rc.type == "aws_s3_bucket_server_side_encryption_configuration"
  rc.name == name
}`,
    check: (p) => (p.encryption ? [] : ["aws_s3_bucket.app_storage: no server-side encryption configuration"]),
  },
  {
    id: "naming",
    title: "Bucket naming convention",
    rego: `deny contains msg if {
  rc := input.resource_changes[_]
  rc.type == "aws_s3_bucket"
  name := rc.change.after.bucket
  not regex.match("^knight-[a-z0-9-]+$", name)
  msg := sprintf("bucket %q must match ^knight-[a-z0-9-]+$", [name])
}`,
    check: (p) => (/^knight-[a-z0-9-]+$/.test(p.bucket) ? [] : [`bucket "${p.bucket}" must match ^knight-[a-z0-9-]+$`]),
  },
];

export function OPADemo() {
  const [selected, setSelected] = useState<PolicyId[]>(["tags", "region"]);
  const [input, setInput] = useState<"knight" | "modified">("knight");
  const [query, setQuery] = useState<"deny" | "allow">("deny");
  const [result, setResult] = useState<string | null>(null);

  const plan = INPUTS[input];
  const policies = POLICIES.filter((p) => selected.includes(p.id));
  const rego = `package terraform\n\nimport rego.v1\n\n${policies.map((p) => `# ── ${p.title}\n${p.rego}`).join("\n\n")}${query === "allow" ? "\n\nallow if count(deny) == 0" : ""}`;
  const inputJson = JSON.stringify(
    {
      resource_changes: [
        { address: "aws_s3_bucket.app_storage", type: "aws_s3_bucket", name: "app_storage", change: { actions: ["create"], after: { bucket: plan.bucket, tags: plan.tags } } },
        ...(plan.encryption ? [{ address: "aws_s3_bucket_server_side_encryption_configuration.app_storage", type: "aws_s3_bucket_server_side_encryption_configuration", name: "app_storage", change: { actions: ["create"] } }] : []),
      ],
      configuration: { provider_config: { aws: { expressions: { region: { constant_value: plan.region } } } } },
    },
    null,
    2,
  );

  function evaluate() {
    const denies = policies.flatMap((p) => p.check(plan));
    setResult(query === "deny" ? JSON.stringify(denies, null, 2) : String(denies.length === 0));
  }

  const denyCount = result && query === "deny" ? (JSON.parse(result) as string[]).length : null;

  return (
    <DemoFrame title="Rego playground" description="Compose a policy bundle, pick a plan input, and evaluate a query – just like opa eval on terraform show -json output. The policies are demonstration Rego (OPA v1 syntax) applied to the KNIGHT bucket's real tags and region.">
      <div className="mb-4 flex flex-wrap gap-4">
        <div>
          <Label>Input (tfplan.json)</Label>
          <Segmented value={input} onChange={(v) => { setInput(v); setResult(null); }} options={[{ value: "knight", label: "KNIGHT stage" }, { value: "modified", label: "Modified (demo)" }]} />
        </div>
        <div>
          <Label>Query</Label>
          <Segmented value={query} onChange={(v) => { setQuery(v); setResult(null); }} options={[{ value: "deny", label: "data.terraform.deny" }, { value: "allow", label: "data.terraform.allow" }]} />
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {POLICIES.map((p) => {
          const on = selected.includes(p.id);
          return (
            <button key={p.id} type="button" onClick={() => { setSelected((s) => (on ? s.filter((x) => x !== p.id) : [...s, p.id])); setResult(null); }} className={cn("rounded-lg border px-3 py-1.5 text-[12.5px] transition", on ? "border-[#7d4cdb] bg-[#7d4cdb]/15 text-ink" : "border-line bg-bg/40 text-ink-3 hover:text-ink-2")}>
              {on ? "✓ " : "+ "}
              {p.title}
            </button>
          );
        })}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <CodeBlock code={rego} lang="rego" title="policy/terraform.rego" maxHeight="26rem" />
        <CodeBlock code={inputJson} lang="json" title="tfplan.json (excerpt)" maxHeight="26rem" />
        <div className="min-w-0 space-y-3">
          <CommandLine command={`opa eval -d policy/ -i tfplan.json --format pretty "data.terraform.${query}"`} />
          <button type="button" onClick={evaluate} disabled={policies.length === 0} className="inline-flex items-center gap-2 rounded-lg bg-[#7d4cdb] px-3.5 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-40">
            <Play className="size-4" /> Evaluate
          </button>
          {result !== null && (
            <>
              <CodeBlock code={result} lang="json" title="result" showLineNumbers={false} copy={false} />
              <div className={cn("rounded-lg border px-3 py-2 text-sm", (denyCount ?? (result === "true" ? 0 : 1)) === 0 ? "border-good/40 bg-good/[0.06] text-[#53c556]" : "border-critical/40 bg-critical/[0.06] text-[#ff8a8a]")}>
                {(denyCount ?? (result === "true" ? 0 : 1)) === 0 ? "✓ Policy satisfied – plan may proceed" : `✗ ${denyCount ?? "Some"} violation(s) – with --fail-defined the pipeline stops here`}
              </div>
            </>
          )}
          <p className="text-xs text-ink-3">Repository reference: docs/01 shows the minimal pattern <span className="font-mono">deny[msg] {"{ input.resource.aws_s3_bucket … }"}</span> (pre-v1 syntax).</p>
        </div>
      </div>
    </DemoFrame>
  );
}
