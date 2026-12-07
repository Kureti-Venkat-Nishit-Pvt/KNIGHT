"use client";

import { useMemo, useState } from "react";
import { repoFiles } from "@/data/generated/repo-files";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { CommandLine, DemoFrame, Label, Segmented } from "./shared";

type Fmt = "markdown table" | "markdown document" | "json" | "yaml" | "asciidoc" | "inject";

/** Parse the real module files from the repository snapshot. */
function parseModule() {
  const vars = [...repoFiles["terragrunt/modules/s3-bucket/variables.tf"].content.matchAll(/variable "(\w+)" \{([\s\S]*?)\n\}/g)].map((m) => ({
    name: m[1],
    description: /description\s*=\s*"([^"]*)"/.exec(m[2])?.[1] ?? "",
    type: /type\s*=\s*(\w+)/.exec(m[2])?.[1] ?? "any",
    default: /default\s*=\s*"([^"]*)"/.exec(m[2])?.[1],
  }));
  const outputs = [...repoFiles["terragrunt/modules/s3-bucket/outputs.tf"].content.matchAll(/output "(\w+)" \{([\s\S]*?)\n\}/g)].map((m) => ({ name: m[1], description: /description\s*=\s*"([^"]*)"/.exec(m[2])?.[1] ?? "" }));
  const resources = [...repoFiles["terragrunt/modules/s3-bucket/main.tf"].content.matchAll(/resource "(\w+)" "(\w+)"/g)].map((m) => `${m[1]}.${m[2]}`);
  const versions = repoFiles["terragrunt/modules/s3-bucket/versions.tf"].content;
  const tfReq = /required_version\s*=\s*"([^"]+)"/.exec(versions)?.[1] ?? "";
  const awsReq = /version\s*=\s*"(~>[^"]+)"/.exec(versions)?.[1] ?? "";
  return { vars, outputs, resources, tfReq, awsReq };
}

const MOD = parseModule();

export function TerraformDocsDemo() {
  const [fmt, setFmt] = useState<Fmt>("markdown table");
  const mod = MOD;

  const out = useMemo(() => {
    const req = (v?: string) => (v === undefined ? "n/a" : `"${v}"`);
    const mdTable = [
      "## Requirements",
      "",
      "| Name | Version |",
      "|------|---------|",
      `| terraform | ${mod.tfReq} |`,
      `| aws | ${mod.awsReq} |`,
      "",
      "## Providers",
      "",
      "| Name | Version |",
      "|------|---------|",
      `| aws | ${mod.awsReq} |`,
      "",
      "## Resources",
      "",
      "| Name | Type |",
      "|------|------|",
      ...mod.resources.map((r) => `| [${r}](https://registry.terraform.io/providers/hashicorp/aws/latest/docs/resources/${r.split(".")[0].replace("aws_", "")}) | resource |`),
      "",
      "## Inputs",
      "",
      "| Name | Description | Type | Default | Required |",
      "|------|-------------|------|---------|:--------:|",
      ...[...mod.vars].sort((a, b) => a.name.localeCompare(b.name)).map((v) => `| ${v.name} | ${v.description} | \`${v.type}\` | \`${req(v.default)}\` | ${v.default === undefined ? "yes" : "no"} |`),
      "",
      "## Outputs",
      "",
      "| Name | Description |",
      "|------|-------------|",
      ...mod.outputs.map((o) => `| ${o.name} | ${o.description} |`),
    ].join("\n");
    switch (fmt) {
      case "markdown table":
        return { code: mdTable, lang: "text" as const };
      case "markdown document":
        return {
          code: ["## Inputs", "", ...mod.vars.flatMap((v) => [`### ${v.name}`, "", `Description: ${v.description}`, "", `Type: \`${v.type}\``, "", ...(v.default !== undefined ? [`Default: \`"${v.default}"\``, ""] : ["Required: yes", ""])]), "## Outputs", "", ...mod.outputs.flatMap((o) => [`### ${o.name}`, "", `Description: ${o.description}`, ""])].join("\n"),
          lang: "text" as const,
        };
      case "json":
        return {
          code: JSON.stringify(
            {
              requirements: [{ name: "terraform", version: mod.tfReq }, { name: "aws", version: mod.awsReq }],
              inputs: mod.vars.map((v) => ({ name: v.name, type: v.type, description: v.description, default: v.default ?? null, required: v.default === undefined })),
              outputs: mod.outputs,
              resources: mod.resources.map((r) => ({ type: r.split(".")[0], name: r.split(".")[1], mode: "managed" })),
            },
            null,
            2,
          ),
          lang: "json" as const,
        };
      case "yaml":
        return {
          code: ["inputs:", ...mod.vars.flatMap((v) => [`  - name: ${v.name}`, `    type: ${v.type}`, `    description: ${v.description}`, `    default: ${v.default ?? "null"}`, `    required: ${v.default === undefined}`]), "outputs:", ...mod.outputs.flatMap((o) => [`  - name: ${o.name}`, `    description: ${o.description}`]), "resources:", ...mod.resources.map((r) => `  - ${r}`)].join("\n"),
          lang: "yaml" as const,
        };
      case "asciidoc":
        return { code: ["== Inputs", "", '[cols="a,a,a,a,a",options="header"]', "|===", "|Name |Description |Type |Default |Required", ...mod.vars.map((v) => `|${v.name} |${v.description} |${v.type} |${v.default ?? "n/a"} |${v.default === undefined ? "yes" : "no"}`), "|==="].join("\n"), lang: "text" as const };
      case "inject":
        return { code: ["# s3-bucket module", "", "Reusable S3 storage module shared by every KNIGHT environment.", "Hand-written text above the markers is preserved.", "", "<!-- BEGIN_TF_DOCS -->", mdTable, "<!-- END_TF_DOCS -->"].join("\n"), lang: "text" as const };
    }
  }, [fmt, mod]);

  const cmd =
    fmt === "inject" ? "terraform-docs markdown table --output-file README.md --output-mode inject terragrunt/modules/s3-bucket" : `terraform-docs ${fmt} terragrunt/modules/s3-bucket`;

  return (
    <DemoFrame title="Live documentation generator" description="This output is generated in your browser by parsing the real terragrunt/modules/s3-bucket files (variables, outputs, resources, versions). Pick a formatter to compare.">
      <div className="mb-4">
        <Label>Formatter</Label>
        <Segmented value={fmt} onChange={setFmt} options={(["markdown table", "markdown document", "json", "yaml", "asciidoc", "inject"] as Fmt[]).map((f) => ({ value: f, label: f === "inject" ? "inject into README" : f }))} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-3">
          <CodeBlock code={repoFiles["terragrunt/modules/s3-bucket/variables.tf"].content} lang="hcl" title="variables.tf" badge={<SourceBadge kind="repo" path="terragrunt/modules/s3-bucket/variables.tf" />} />
          <CodeBlock code={repoFiles["terragrunt/modules/s3-bucket/outputs.tf"].content} lang="hcl" title="outputs.tf" badge={<SourceBadge kind="repo" path="terragrunt/modules/s3-bucket/outputs.tf" />} />
        </div>
        <div className="min-w-0 space-y-2">
          <CommandLine command={cmd} />
          <CodeBlock code={out.code} lang={out.lang} title={fmt === "inject" ? "README.md" : "stdout"} maxHeight="30rem" />
        </div>
      </div>
    </DemoFrame>
  );
}
