import type { Metadata } from "next";
import { WorkflowExplorer } from "@/components/diagrams/WorkflowExplorer";
import { PageHeader } from "@/components/ui/PageHeader";
import { SimulatedNotice } from "@/components/ui/SourceBadge";
import { WORKFLOWS } from "@/data/workflows";

export const metadata: Metadata = { title: "Tool Workflows" };

export default function WorkflowsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Page 5 · Individual tool workflows"
        title="How each tool fits into the flow"
        description={`${WORKFLOWS.length} workflows, each with its own steps, failure branch and remediation loop. Pick a command variation and run it: the diagram follows the path that variation's (simulated) result takes. Click any step for detail.`}
      />
      <SimulatedNotice className="mb-5">Workflow runs and outputs are illustrative. Variations marked “Repo code” model the KNIGHT repository; others are demonstration inputs.</SimulatedNotice>
      <WorkflowExplorer />
    </>
  );
}
