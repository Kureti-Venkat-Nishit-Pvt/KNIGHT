import type { Metadata } from "next";
import { LifecycleExplorer } from "@/components/lifecycle/LifecycleExplorer";
import { Card } from "@/components/ui/Card";
import { PageHeader, SectionTitle } from "@/components/ui/PageHeader";
import { SourceBadge } from "@/components/ui/SourceBadge";

export const metadata: Metadata = { title: "Terraform Lifecycle" };

const GATES = [
  { stage: "Design", color: "var(--color-design)", knight: ["terraform_fmt (pre-commit)", "terraform_validate (pre-commit)", "tflint (pre-commit)"], out: "Formatted, linted HCL committed" },
  { stage: "Plan & Validate", color: "var(--color-plan)", knight: ["tfsec (pre-commit)", "terraform fmt -check (CI)", "terraform validate (CI)", "terraform plan – matrix stage/prod (CI)", "terragrunt run-all plan (CI)"], out: "Reviewed execution plan" },
  { stage: "Deploy", color: "var(--color-deploy)", knight: ["bootstrap-terraform-backend.sh (CI)", "terraform apply -auto-approve on push (CI)", "terragrunt run-all apply on push (CI)"], out: "S3 buckets in us-east-1, state in S3 + DynamoDB lock" },
];

export default function LifecyclePage() {
  return (
    <>
      <PageHeader
        eyebrow="Page 3 · Terraform lifecycle"
        title="Design → Plan & Validate → Deploy"
        description="Watch a change move through the three stages. Click any tool to see its purpose, where it sits in the workflow and how the KNIGHT repository uses it."
      />
      <LifecycleExplorer />

      <section className="mt-10">
        <SectionTitle title="What KNIGHT runs at each stage today" description="Derived from .pre-commit-config.yaml and the two GitHub Actions workflows." />
        <div className="grid gap-4 md:grid-cols-3">
          {GATES.map((g) => (
            <Card key={g.stage} className="p-4">
              <div className="mb-2 flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: g.color }} />
                <h3 className="font-semibold text-ink">{g.stage}</h3>
              </div>
              <ul className="space-y-1.5 text-[13px] text-ink-2">
                {g.knight.map((k) => (
                  <li key={k} className="flex gap-2">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-ink-3" />
                    <span className="font-mono text-[12px]">{k}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 border-t border-line pt-2 text-xs text-ink-3">Result: {g.out}</div>
            </Card>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <SourceBadge kind="repo" path=".pre-commit-config.yaml" />
          <SourceBadge kind="repo" path=".github/workflows/terraform-pipeline.yml" />
          <SourceBadge kind="repo" path=".github/workflows/terragrunt-pipeline.yml" />
        </div>
      </section>
    </>
  );
}
