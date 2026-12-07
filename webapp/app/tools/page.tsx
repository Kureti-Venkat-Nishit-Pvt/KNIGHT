import type { Metadata } from "next";
import { ToolExplorer } from "@/components/tools/ToolExplorer";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { STATUS_META } from "@/data/repo";
import { TOOLS } from "@/data/tools";
import { StatusBadge } from "@/components/tools/StatusBadge";

export const metadata: Metadata = { title: "DevSecOps Tools" };

export default function ToolsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Page 4 · DevSecOps tools"
        title="The KNIGHT toolchain"
        description={`${TOOLS.length} tools across code, infrastructure, policy, container, cloud and Kubernetes security. Each tool page has its own interactive demonstration – a hardening lab for Checkov, an inline-ignore editor for tfsec, a Rego playground for OPA, a policy gate for Conftest, and so on.`}
      />
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        {(["implemented", "documented", "reference"] as const).map((s) => (
          <Card key={s} className="p-4">
            <div className="mb-1 flex items-center justify-between">
              <StatusBadge status={s} />
              <span className="text-2xl font-semibold text-ink">{TOOLS.filter((t) => t.status === s).length}</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-3">{STATUS_META[s].description}</p>
          </Card>
        ))}
      </div>
      <ToolExplorer />
    </>
  );
}
