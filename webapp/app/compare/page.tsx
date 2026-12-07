import type { Metadata } from "next";
import { ArchitectureDiagram } from "@/components/compare/ArchitectureDiagram";
import { BackendDiff } from "@/components/compare/BackendDiff";
import { CompareExplorer } from "@/components/compare/CompareExplorer";
import { DryChart } from "@/components/compare/DryChart";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { PageHeader, SectionTitle } from "@/components/ui/PageHeader";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { repoFiles } from "@/data/generated/repo-files";

export const metadata: Metadata = { title: "Terraform vs Terragrunt" };

const SCENARIOS: [string, number, number, string][] = [
  ["Learning Terraform", 5, 2, "Terraform"],
  ["Proof of Concept (PoC)", 5, 2, "Terraform"],
  ["Single Environment Deployment", 5, 2, "Terraform"],
  ["Small Infrastructure", 4, 3, "Terraform"],
  ["Multiple Environments (Dev/QA/UAT/Prod)", 3, 5, "Terragrunt"],
  ["Shared Infrastructure Modules", 3, 5, "Terragrunt"],
  ["Multiple Cloud Accounts", 2, 5, "Terragrunt"],
  ["Large Enterprise Projects", 2, 5, "Terragrunt"],
  ["Hundreds of Terraform Modules", 1, 5, "Terragrunt"],
  ["Centralized Remote State", 2, 5, "Terragrunt"],
];

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export default function ComparePage() {
  return (
    <>
      <PageHeader
        eyebrow="Page 7 · Terraform vs Terragrunt"
        title="One S3 stack, implemented twice"
        description="KNIGHT's core idea: the same AWS resources live in terraform/ (raw Terraform, per-environment copies) and terragrunt/ (root config + shared module). Every comparison below uses the repository's real files."
      />

      <section className="mb-10">
        <ArchitectureDiagram />
      </section>

      <section className="mb-10">
        <SectionTitle title="Interactive comparison" description="Ten dimensions. Expand a row to see the files behind the claim." />
        <CompareExplorer />
      </section>

      <section className="mb-10 grid gap-6 xl:grid-cols-2">
        <BackendDiff />
        <DryChart />
      </section>

      <section className="mb-10">
        <SectionTitle title="Practical code comparison" description="The prod environment, both ways." />
        <div className="grid gap-4 lg:grid-cols-2">
          <CodeBlock code={repoFiles["terraform/prod/main.tf"].content} lang="hcl" title={`terraform/prod/main.tf (${repoFiles["terraform/prod/main.tf"].lines} lines + backend, variables, outputs)`} badge={<SourceBadge kind="repo" path="terraform/prod/main.tf" />} maxHeight="26rem" />
          <div className="space-y-4">
            <CodeBlock code={repoFiles["terragrunt/prod/terragrunt.hcl"].content} lang="hcl" title={`terragrunt/prod/terragrunt.hcl (${repoFiles["terragrunt/prod/terragrunt.hcl"].lines} lines – the whole environment)`} badge={<SourceBadge kind="repo" path="terragrunt/prod/terragrunt.hcl" />} />
            <CodeBlock code={repoFiles["terragrunt/terragrunt.hcl"].content} lang="hcl" title="terragrunt/terragrunt.hcl (root, shared by all)" badge={<SourceBadge kind="repo" path="terragrunt/terragrunt.hcl" />} maxHeight="18rem" />
          </div>
        </div>
      </section>

      <section>
        <SectionTitle title="When should we use which?" description="From docs/03-KNIGHT_TF_Matrix_Summary.md." />
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-panel-2 text-left text-xs text-ink-3">
              <tr>
                <th className="px-4 py-2 font-medium">Scenario</th>
                <th className="px-4 py-2 font-medium text-[#c4b5fd]">Terraform</th>
                <th className="px-4 py-2 font-medium text-terragrunt">Terragrunt</th>
                <th className="px-4 py-2 font-medium">Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SCENARIOS.map(([s, tf, tg, rec]) => (
                <tr key={s} className="bg-panel/50">
                  <td className="px-4 py-2 text-ink">{s}</td>
                  <td className="px-4 py-2 font-mono text-[#c4b5fd]" aria-label={`${tf} of 5`}>{stars(tf)}</td>
                  <td className="px-4 py-2 font-mono text-terragrunt" aria-label={`${tg} of 5`}>{stars(tg)}</td>
                  <td className={rec === "Terragrunt" ? "px-4 py-2 font-medium text-terragrunt" : "px-4 py-2 font-medium text-[#c4b5fd]"}>{rec}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-2">
          <SourceBadge kind="docs" path="docs/03-KNIGHT_TF_Matrix_Summary.md" />
        </div>
      </section>
    </>
  );
}
