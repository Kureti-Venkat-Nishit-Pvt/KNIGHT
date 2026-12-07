import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import { GhaExplorer } from "@/components/gha/GhaExplorer";
import { OidcFlow } from "@/components/gha/OidcFlow";
import { Expandable } from "@/components/ui/Expandable";
import { PageHeader, SectionTitle } from "@/components/ui/PageHeader";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { GHA_CONCEPTS } from "@/data/github-actions";
import { REVIEW_NOTES } from "@/data/repo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "GitHub Actions" };

const SEV = {
  high: { icon: ShieldAlert, cls: "border-critical/40 bg-critical/[0.05]", label: "High", text: "text-[#ff8a8a]" },
  medium: { icon: AlertTriangle, cls: "border-warn/40 bg-warn/[0.05]", label: "Medium", text: "text-warn" },
  low: { icon: Info, cls: "border-line bg-panel/60", label: "Low", text: "text-ink-2" },
} as const;

export default function GithubActionsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Page 8 · GitHub Actions"
        title="Terraform & DevSecOps in GitHub Actions"
        description="Start from KNIGHT's two real workflows, then compare with demonstration workflows that add OIDC, security scanning with SARIF, policy gates, plan artifacts, environment approvals and drift detection. Switch the trigger event to see which jobs run."
      />

      <section className="mb-10">
        <GhaExplorer />
      </section>

      <section className="mb-10">
        <OidcFlow />
      </section>

      <section className="mb-10">
        <SectionTitle title="Core concepts" description="Workflow structure, triggers, protection, secrets, OIDC, plan/apply, scanning, approvals and artifacts." />
        <div className="grid gap-3 md:grid-cols-2">
          {GHA_CONCEPTS.map((c, i) => (
            <Expandable key={c.id} title={c.title} defaultOpen={i < 2}>
              <p className="text-sm leading-relaxed text-ink-2">{c.body}</p>
            </Expandable>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle id="review" title="Repository review notes" description="Observations from reading K_Test_2's workflows and configuration – improvement opportunities, not failures." />
        <div className="grid gap-3 md:grid-cols-2">
          {REVIEW_NOTES.map((n) => {
            const s = SEV[n.severity];
            const Icon = s.icon;
            return (
              <div key={n.title} className={cn("rounded-xl border p-4", s.cls)}>
                <div className="mb-1 flex items-center gap-2">
                  <Icon className={cn("size-4", s.text)} />
                  <span className="font-medium text-ink">{n.title}</span>
                  <span className={cn("ml-auto text-[11px] font-semibold uppercase", s.text)}>{s.label}</span>
                </div>
                <p className="text-[13px] leading-relaxed text-ink-2">{n.detail}</p>
                <div className="mt-2">
                  <SourceBadge kind="repo" path={n.file} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
