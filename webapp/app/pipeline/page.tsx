import type { Metadata } from "next";
import { PipelineSimulator } from "@/components/pipeline/PipelineSimulator";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { SimulatedNotice } from "@/components/ui/SourceBadge";
import { PIPELINE, REQUIREMENT_META } from "@/data/pipeline";

export const metadata: Metadata = { title: "DevSecOps Pipeline" };

export default function PipelinePage() {
  const count = (r: keyof typeof REQUIREMENT_META) => PIPELINE.filter((p) => p.requirement === r).length;
  const knight = PIPELINE.filter((p) => p.knight !== "none").length;
  return (
    <>
      <PageHeader
        eyebrow="Page 6 · Overall DevSecOps workflow"
        title="End-to-end pipeline with security gates"
        description="Developer → GitHub → secret & code scanning → Terraform quality → IaC security → plan → policy → runtime security → approval → apply → cloud. Choose a scenario and run it: gates stop the pipeline, later stages are not run, and the failing stage opens its remediation flow."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(["mandatory", "optional", "environment"] as const).map((r) => (
          <Card key={r} className="p-4">
            <div className="text-2xl font-semibold text-ink">{count(r)}</div>
            <div className="text-sm font-medium text-ink-2">{REQUIREMENT_META[r].label}</div>
            <div className="text-xs text-ink-3">{REQUIREMENT_META[r].description}</div>
          </Card>
        ))}
        <Card className="p-4">
          <div className="text-2xl font-semibold text-deploy">
            {knight}/{PIPELINE.length}
          </div>
          <div className="text-sm font-medium text-ink-2">Stages KNIGHT runs today</div>
          <div className="text-xs text-ink-3">Locally (pre-commit) or in GitHub Actions on K_Test_2.</div>
        </Card>
      </div>
      <SimulatedNotice className="mb-5">This is the target pipeline design. Toggle “Show KNIGHT coverage” to see which stages the repository implements today. All outputs are illustrative.</SimulatedNotice>
      <PipelineSimulator />
    </>
  );
}
