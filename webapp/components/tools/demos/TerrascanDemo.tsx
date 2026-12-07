"use client";

import { useMemo, useState } from "react";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { CommandLine, DemoFrame, Label, Segmented, SevBadge } from "./shared";

type Format = "human" | "json" | "yaml" | "sarif" | "junit-xml";
type IacType = "terraform" | "k8s" | "docker";

const VIOLATIONS: Record<IacType, { rule: string; desc: string; sev: "HIGH" | "MEDIUM" | "LOW"; file: string; line: number; category: string }[]> = {
  terraform: [
    { rule: "s3BucketLogging", desc: "Ensure that S3 bucket has access logging enabled", sev: "MEDIUM", file: "main.tf", line: 17, category: "Logging and Monitoring" },
    { rule: "s3BucketCmkEncryption", desc: "Ensure S3 buckets use a customer managed KMS key", sev: "HIGH", file: "main.tf", line: 37, category: "Data Protection" },
  ],
  k8s: [
    { rule: "privilegedContainer", desc: "Container should not run in privileged mode", sev: "HIGH", file: "deployment.yaml", line: 21, category: "Compliance Validation" },
    { rule: "noReadOnlyRootFs", desc: "Container root filesystem should be read-only", sev: "LOW", file: "deployment.yaml", line: 19, category: "Infrastructure Security" },
    { rule: "cpuLimitsNotSet", desc: "CPU limits should be set", sev: "MEDIUM", file: "deployment.yaml", line: 24, category: "Resource Management" },
  ],
  docker: [{ rule: "dockerUserRoot", desc: "Ensure the container does not run as root (USER not set)", sev: "MEDIUM", file: "Dockerfile", line: 1, category: "Infrastructure Security" }],
};

const POLICIES: Record<IacType, number> = { terraform: 146, k8s: 42, docker: 18 };
const DIRS: Record<IacType, string> = { terraform: "terraform/stage", k8s: "k8s/", docker: "." };

function render(fmt: Format, iac: IacType) {
  const v = VIOLATIONS[iac];
  const counts = { LOW: v.filter((x) => x.sev === "LOW").length, MEDIUM: v.filter((x) => x.sev === "MEDIUM").length, HIGH: v.filter((x) => x.sev === "HIGH").length };
  switch (fmt) {
    case "human":
      return [
        "Violation Details -",
        ...v.flatMap((x) => ["", `\tDescription    :\t${x.desc}`, `\tFile           :\t${x.file}`, `\tLine           :\t${x.line}`, `\tSeverity       :\t${x.sev}`]),
        "",
        "Scan Summary -",
        "",
        `\tFile/Folder         :\t${DIRS[iac]}`,
        `\tIaC Type            :\t${iac}`,
        `\tPolicies Validated  :\t${POLICIES[iac]}`,
        `\tViolated Policies   :\t${v.length}`,
        `\tLow                 :\t${counts.LOW}`,
        `\tMedium              :\t${counts.MEDIUM}`,
        `\tHigh                :\t${counts.HIGH}`,
      ].join("\n");
    case "json":
      return JSON.stringify(
        {
          results: {
            violations: v.map((x) => ({ rule_name: x.rule, description: x.desc, severity: x.sev, category: x.category, file: x.file, line: x.line })),
            scan_summary: { file_folder: DIRS[iac], iac_type: iac, policies_validated: POLICIES[iac], violated_policies: v.length, low: counts.LOW, medium: counts.MEDIUM, high: counts.HIGH },
          },
        },
        null,
        2,
      );
    case "yaml":
      return ["results:", "  violations:", ...v.flatMap((x) => [`    - rule_name: ${x.rule}`, `      description: ${x.desc}`, `      severity: ${x.sev}`, `      file: ${x.file}`, `      line: ${x.line}`]), "  scan_summary:", `    policies_validated: ${POLICIES[iac]}`, `    violated_policies: ${v.length}`].join("\n");
    case "sarif":
      return JSON.stringify(
        {
          version: "2.1.0",
          runs: [{ tool: { driver: { name: "terrascan" } }, results: v.map((x) => ({ ruleId: x.rule, level: x.sev === "HIGH" ? "error" : "warning", message: { text: x.desc }, locations: [{ physicalLocation: { artifactLocation: { uri: x.file }, region: { startLine: x.line } } }] })) }],
        },
        null,
        2,
      );
    case "junit-xml":
      return [
        `<testsuites name="TERRASCAN_POLICY_SUITES" tests="${POLICIES[iac]}" failures="${v.length}">`,
        `  <testsuite name="${DIRS[iac]}" tests="${POLICIES[iac]}" failures="${v.length}" package="${DIRS[iac]}">`,
        ...v.flatMap((x) => [`    <testcase classname="${x.file}" name="[ERROR] resource: line: ${x.line}, rule: ${x.rule}">`, `      <failure message="${x.desc}" type="${x.sev}"></failure>`, "    </testcase>"]),
        "  </testsuite>",
        "</testsuites>",
      ].join("\n");
  }
}

export function TerrascanDemo() {
  const [fmt, setFmt] = useState<Format>("human");
  const [iac, setIac] = useState<IacType>("terraform");
  const out = useMemo(() => render(fmt, iac), [fmt, iac]);
  const cmd = `terrascan scan -i ${iac}${iac === "terraform" ? " -t aws" : ""} -d ${DIRS[iac]}${fmt !== "human" ? ` -o ${fmt}` : ""}`;
  const lang = fmt === "json" || fmt === "sarif" ? "json" : fmt === "yaml" ? "yaml" : "console";

  return (
    <DemoFrame title="Policy-pack & output-format switcher" description="One Rego policy engine, many IaC types and report formats. Change the IaC type to load a different policy pack and the output format to see how the same violations are reported for humans, scripts, code scanning (SARIF) or CI test dashboards (JUnit).">
      <div className="mb-4 flex flex-wrap gap-4">
        <div>
          <Label>-i (IaC type)</Label>
          <Segmented value={iac} onChange={setIac} options={[{ value: "terraform", label: "terraform" }, { value: "k8s", label: "k8s" }, { value: "docker", label: "docker" }]} />
        </div>
        <div>
          <Label>-o (output)</Label>
          <Segmented value={fmt} onChange={setFmt} options={(["human", "json", "yaml", "sarif", "junit-xml"] as Format[]).map((f) => ({ value: f, label: f }))} />
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-3">
          <Label>Violations ({POLICIES[iac]} policies validated)</Label>
          <ul className="space-y-2">
            {VIOLATIONS[iac].map((v) => (
              <li key={v.rule} className="rounded-lg border border-line bg-bg/40 p-3">
                <div className="flex items-center gap-2">
                  <SevBadge sev={v.sev} />
                  <span className="font-mono text-[12px] text-ink">{v.rule}</span>
                </div>
                <div className="mt-1 text-[13px] text-ink-2">{v.desc}</div>
                <div className="mt-1 font-mono text-[11px] text-ink-3">
                  {v.file}:{v.line} · {v.category}
                </div>
              </li>
            ))}
          </ul>
          {iac === "terraform" && <p className="text-xs text-ink-3">Same two accepted risks that KNIGHT suppresses for tfsec. Terrascan has its own inline syntax: <span className="font-mono">#ts:skip=&lt;rule&gt; &lt;reason&gt;</span>.</p>}
          {iac !== "terraform" && <p className="text-xs text-ink-3">Demonstration input – K_Test_2 has no Kubernetes manifests or Dockerfiles.</p>}
        </div>
        <div className="min-w-0 space-y-2">
          <CommandLine command={cmd} />
          <CodeBlock code={out} lang={lang} title={`stdout (${fmt})`} maxHeight="24rem" />
          <p className="text-xs text-ink-3">Exit code 3 when violations are found – the pipeline gate.</p>
        </div>
      </div>
    </DemoFrame>
  );
}
