import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  neutral: "border-line-strong bg-elevated text-ink-2",
  design: "border-design/40 bg-design/10 text-design",
  plan: "border-plan/40 bg-plan/10 text-plan",
  security: "border-security/40 bg-security/10 text-security",
  deploy: "border-deploy/40 bg-deploy/10 text-deploy",
  terraform: "border-terraform/40 bg-terraform/10 text-[#c4b5fd]",
  terragrunt: "border-terragrunt/40 bg-terragrunt/10 text-terragrunt",
  aws: "border-aws/40 bg-aws/10 text-aws",
  azure: "border-azure/40 bg-azure/10 text-azure",
  good: "border-good/40 bg-good/10 text-[#53c556]",
  warn: "border-warn/40 bg-warn/10 text-warn",
  critical: "border-critical/50 bg-critical/10 text-[#ff8a8a]",
} as const;

export type BadgeTone = keyof typeof tones;

export function Badge({ tone = "neutral", children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-4", tones[tone], className)}>
      {children}
    </span>
  );
}
