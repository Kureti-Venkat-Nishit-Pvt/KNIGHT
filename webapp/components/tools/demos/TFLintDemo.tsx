"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { CommandLine, DemoFrame, Label, Segmented, Toggle } from "./shared";

type RuleId = "aws_instance_invalid_type" | "terraform_unused_declarations" | "terraform_documented_variables" | "terraform_typed_variables" | "terraform_naming_convention" | "terraform_required_version" | "terraform_deprecated_interpolation";

const RULES: { id: RuleId; plugin: "core" | "aws"; level: "error" | "warning"; defaultOn: boolean; desc: string }[] = [
  { id: "aws_instance_invalid_type", plugin: "aws", level: "error", defaultOn: true, desc: "Instance type exists in AWS" },
  { id: "terraform_unused_declarations", plugin: "core", level: "warning", defaultOn: true, desc: "No unused variables/locals/data" },
  { id: "terraform_documented_variables", plugin: "core", level: "warning", defaultOn: false, desc: "Variables have descriptions" },
  { id: "terraform_typed_variables", plugin: "core", level: "warning", defaultOn: true, desc: "Variables declare a type" },
  { id: "terraform_naming_convention", plugin: "core", level: "warning", defaultOn: false, desc: "snake_case names" },
  { id: "terraform_required_version", plugin: "core", level: "warning", defaultOn: true, desc: "required_version is set" },
  { id: "terraform_deprecated_interpolation", plugin: "core", level: "warning", defaultOn: true, desc: 'No "${var.x}"-only interpolation' },
];

type Target = "knight" | "demo";

const CODE: Record<Target, { file: string; code: string; issues: { rule: RuleId; line: number; msg: string }[] }> = {
  knight: {
    file: "terraform/stage (repo)",
    code: `terraform {\n  required_version = ">= 1.5.0"\n  ...\n}\n\nvariable "aws_region" {\n  description = "AWS region to deploy resources into."\n  type        = string\n  default     = "us-east-1"\n}\n\nprovider "aws" {\n  region = var.aws_region\n}`,
    issues: [],
  },
  demo: {
    file: "compute.tf (demo)",
    code: `resource "aws_instance" "WebServer" {\n  ami           = "ami-0abcdef1234567890"\n  instance_type = "t2.superxl"\n  subnet_id     = "\${var.subnet}"\n}\n\nvariable "subnet" {}\n\nvariable "legacy_az" {\n  type = string\n}`,
    issues: [
      { rule: "aws_instance_invalid_type", line: 3, msg: '"t2.superxl" is an invalid value as instance_type' },
      { rule: "terraform_naming_convention", line: 1, msg: 'resource name "WebServer" must match the following format: snake_case' },
      { rule: "terraform_deprecated_interpolation", line: 4, msg: "Interpolation-only expressions are deprecated in Terraform v0.12.14" },
      { rule: "terraform_typed_variables", line: 7, msg: '`subnet` variable has no type' },
      { rule: "terraform_documented_variables", line: 7, msg: '`subnet` variable has no description' },
      { rule: "terraform_documented_variables", line: 9, msg: '`legacy_az` variable has no description' },
      { rule: "terraform_unused_declarations", line: 9, msg: 'variable "legacy_az" is declared but not used' },
      { rule: "terraform_required_version", line: 1, msg: 'terraform "required_version" attribute is required' },
    ],
  },
};

export function TFLintDemo() {
  const [enabled, setEnabled] = useState<Record<RuleId, boolean>>(() => Object.fromEntries(RULES.map((r) => [r.id, r.defaultOn])) as Record<RuleId, boolean>);
  const [awsPlugin, setAwsPlugin] = useState(true);
  const [target, setTarget] = useState<Target>("demo");
  const [minSev, setMinSev] = useState<"warning" | "error">("warning");

  const active = (id: RuleId) => enabled[id] && (RULES.find((r) => r.id === id)!.plugin === "core" || awsPlugin);
  const issues = CODE[target].issues.filter((i) => active(i.rule));
  const errors = issues.filter((i) => RULES.find((r) => r.id === i.rule)!.level === "error");
  const fails = minSev === "error" ? errors.length > 0 : issues.length > 0;

  const config = [
    'plugin "terraform" {',
    "  enabled = true",
    '  preset  = "recommended"',
    "}",
    "",
    ...(awsPlugin ? ['plugin "aws" {', "  enabled = true", '  version = "0.36.0"', '  source  = "github.com/terraform-linters/tflint-ruleset-aws"', "}", ""] : []),
    ...RULES.filter((r) => r.plugin === "core" || awsPlugin).map((r) => `rule "${r.id}" {\n  enabled = ${enabled[r.id]}\n}`),
  ].join("\n");

  return (
    <DemoFrame title=".tflint.hcl rule builder" description="Enable rules and plugins, choose code to lint, and see which issues TFLint reports. KNIGHT's own code passes; the demo module shows mistakes that terraform validate does not catch.">
      <div className="mb-4 flex flex-wrap gap-4">
        <div>
          <Label>Lint target</Label>
          <Segmented value={target} onChange={setTarget} options={[{ value: "demo", label: "Broken demo module" }, { value: "knight", label: "KNIGHT terraform/stage" }]} />
        </div>
        <div>
          <Label>--minimum-failure-severity</Label>
          <Segmented value={minSev} onChange={setMinSev} options={[{ value: "warning", label: "warning" }, { value: "error", label: "error" }]} />
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <Label>Plugins & rules</Label>
          <Toggle checked={awsPlugin} onChange={setAwsPlugin} label={<span className="font-mono text-[12px]">tflint-ruleset-aws</span>} hint="Provider-aware rules (requires tflint --init)" tone="deploy" />
          {RULES.map((r) => (
            <label key={r.id} className={cn("flex items-start gap-2 rounded-md px-2 py-1.5 text-[12px]", r.plugin === "aws" && !awsPlugin && "opacity-40")}>
              <input type="checkbox" disabled={r.plugin === "aws" && !awsPlugin} checked={enabled[r.id]} onChange={(e) => setEnabled((s) => ({ ...s, [r.id]: e.target.checked }))} className="mt-0.5 accent-[var(--color-plan)]" />
              <span>
                <span className="block font-mono text-ink">{r.id}</span>
                <span className="text-ink-3">
                  {r.desc} · {r.level}
                </span>
              </span>
            </label>
          ))}
        </div>
        <div className="min-w-0 space-y-3">
          <CodeBlock code={CODE[target].code} lang="hcl" title={CODE[target].file} highlightLines={[...new Set(issues.map((i) => i.line))]} maxHeight="22rem" />
          <CodeBlock code={config} lang="hcl" title=".tflint.hcl (generated)" maxHeight="14rem" />
        </div>
        <div className="min-w-0 space-y-3">
          <CommandLine command={`tflint --init && tflint${minSev === "error" ? " --minimum-failure-severity=error" : ""}`} />
          <div className="rounded-lg border border-line bg-[#070a10] p-3 font-mono text-[12px] leading-relaxed">
            {issues.length === 0 ? (
              <span className="text-ink-3">(no output – 0 issues, exit code 0)</span>
            ) : (
              <>
                <div className="mb-2 text-ink">{issues.length} issue(s) found:</div>
                {issues.map((i, idx) => {
                  const lvl = RULES.find((r) => r.id === i.rule)!.level;
                  return (
                    <div key={idx} className="mb-2">
                      <span className={lvl === "error" ? "text-[#ff8a8a]" : "text-warn"}>{lvl === "error" ? "Error" : "Warning"}:</span> <span className="text-ink-2">{i.msg}</span> <span className="text-ink-3">({i.rule})</span>
                      <div className="text-ink-3">  on {CODE[target].file.split(" ")[0]} line {i.line}</div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
          <div className={cn("rounded-lg border px-3 py-2 text-sm font-medium", fails ? "border-critical/40 bg-critical/[0.06] text-[#ff8a8a]" : "border-good/40 bg-good/[0.06] text-[#53c556]")}>
            {fails ? "✗ Exit code 2 – pre-commit hook fails" : issues.length ? "✓ Exit code 0 – warnings printed, not failing" : "✓ Exit code 0 – commit allowed"}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
