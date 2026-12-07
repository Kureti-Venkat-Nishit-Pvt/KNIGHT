import type { Metadata } from "next";
import { CommandExplorer } from "@/components/terminal/CommandExplorer";
import { TerraformTerminal } from "@/components/terminal/TerraformTerminal";
import { Badge } from "@/components/ui/Badge";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { PageHeader, SectionTitle } from "@/components/ui/PageHeader";
import { SimulatedNotice, SourceBadge } from "@/components/ui/SourceBadge";
import { repoFiles } from "@/data/generated/repo-files";
import { REPO_META } from "@/data/repo";
import { TERRAFORM_COMMANDS } from "@/data/terraform-commands";

export const metadata: Metadata = { title: "Terraform Fundamentals" };

const DOCS_ORDER = [
  ["1", "terraform fmt", "Format Terraform Code"],
  ["2", "terraform init", "Initialize Working Directory"],
  ["3", "terraform validate", "Validate Configuration"],
  ["4", "tflint", "Lint Terraform Code"],
  ["5", "checkov", "Security Scan"],
  ["6", "tfsec", "Terraform Security Scan"],
  ["7", "terrascan", "Compliance Scan"],
  ["8", "conftest test", "Evaluate Policies"],
  ["9", "terraform plan", "Generate Execution Plan"],
  ["10", "terraform apply", "Deploy Infrastructure"],
  ["11", "terraform-docs", "Generate Documentation"],
  ["12", "pre-commit run --all-files", "Execute Local Quality Gates"],
  ["13", "terraform destroy", "Clean Up Resources"],
];

export default function TerraformPage() {
  return (
    <>
      <PageHeader
        eyebrow="Page 2 · Terraform Fundamentals"
        title="Terraform command explorer & terminal"
        description={`${TERRAFORM_COMMANDS.length} commands with syntax, examples, expected output, real KNIGHT use cases and security notes – plus a stateful simulator that models the repository's terraform/stage and terraform/prod configurations.`}
      >
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge tone="terraform">Terraform {REPO_META.terraformVersionCi} in CI</Badge>
          <Badge tone="aws">{REPO_META.awsProvider}</Badge>
          <Badge>required_version {REPO_META.requiredVersion}</Badge>
          <Badge>S3 backend + DynamoDB lock</Badge>
        </div>
      </PageHeader>

      <section className="mb-10">
        <SectionTitle title="Interactive terminal simulator" description="Commands change simulated state: plan before init fails, apply fills state, a new workspace starts empty, destroy removes everything." />
        <SimulatedNotice className="mb-4" />
        <TerraformTerminal />
      </section>

      <section className="mb-10">
        <SectionTitle title="Command reference" description="Select a command. ▶ buttons send examples and variations straight into the simulator above." />
        <CommandExplorer />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div>
          <SectionTitle title="The configuration being simulated" description="terraform/stage/main.tf – verbatim from the repository." />
          <CodeBlock code={repoFiles["terraform/stage/main.tf"].content} lang="hcl" title="terraform/stage/main.tf" badge={<SourceBadge kind="repo" path="terraform/stage/main.tf" />} maxHeight="30rem" />
        </div>
        <div>
          <SectionTitle title="Documented demo execution order" description="From docs/01-KNIGHT_TF_Fundamentals_Guide.md → 'Demo Execution Order'." />
          <div className="overflow-hidden rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-panel-2 text-left text-xs text-ink-3">
                <tr>
                  <th className="px-3 py-2 font-medium">Step</th>
                  <th className="px-3 py-2 font-medium">Command / Tool</th>
                  <th className="px-3 py-2 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {DOCS_ORDER.map(([n, c, p]) => (
                  <tr key={n} className="bg-panel/50 hover:bg-elevated/50">
                    <td className="px-3 py-1.5 font-mono text-xs text-ink-3">{n}</td>
                    <td className="px-3 py-1.5 font-mono text-[12.5px] text-ink">{c}</td>
                    <td className="px-3 py-1.5 text-ink-2">{p}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2">
            <SourceBadge kind="docs" path="docs/01-KNIGHT_TF_Fundamentals_Guide.md" />
          </div>
        </div>
      </section>
    </>
  );
}
