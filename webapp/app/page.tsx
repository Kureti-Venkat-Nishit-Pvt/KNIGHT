import { ArrowRight, Cloud, GitBranch, Lock, ShieldCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { ToolInventoryChart } from "@/components/dashboard/ToolInventoryChart";
import { NavIcon } from "@/components/layout/NavIcon";
import { StatusBadge } from "@/components/tools/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { AwsIcon, AzureIcon, GitHubIcon, TerraformIcon, TerragruntIcon } from "@/components/ui/BrandIcons";
import { Card, CardHeader } from "@/components/ui/Card";
import { SectionTitle } from "@/components/ui/PageHeader";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { LIFECYCLE } from "@/data/lifecycle";
import { NAV } from "@/data/navigation";
import { PIPELINE } from "@/data/pipeline";
import { REPO_META, REPO_STATS, REVIEW_NOTES } from "@/data/repo";
import { TERRAFORM_COMMANDS } from "@/data/terraform-commands";
import { TOOLS } from "@/data/tools";
import { REPO_URL } from "@/lib/site";

const STAGE_TONE = { design: "design", plan: "plan", deploy: "deploy" } as const;

export default function Dashboard() {
  const implemented = TOOLS.filter((t) => t.status === "implemented");
  const mandatory = PIPELINE.filter((p) => p.requirement === "mandatory").length;

  return (
    <>
      {/* Hero */}
      <section className="glow-terraform relative mb-8 overflow-hidden rounded-2xl border border-line bg-panel/70 px-6 py-8 md:px-8">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />
        <div className="relative">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge tone="terraform">
              <GitBranch className="size-3" /> {REPO_META.sourceBranch}
            </Badge>
            <Badge tone="aws">
              <Cloud className="size-3" /> {REPO_META.cloud}
            </Badge>
            <Badge>{REPO_META.awsProvider}</Badge>
          </div>
          <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-ink md:text-4xl">KNIGHT – Interactive Terraform &amp; DevSecOps Learning Platform</h1>
          <p className="mt-3 max-w-3xl text-[15px] text-ink-2">{REPO_META.tagline}</p>
          <p className="mt-1 text-xs text-ink-3">{REPO_META.acronym.map((w) => w).join(" · ")}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/terraform" className="inline-flex items-center gap-2 rounded-lg bg-terraform px-4 py-2 text-sm font-semibold text-white hover:brightness-110">
              Open the terminal simulator <ArrowRight className="size-4" />
            </Link>
            <Link href="/pipeline" className="inline-flex items-center gap-2 rounded-lg border border-line-strong bg-elevated px-4 py-2 text-sm font-medium text-ink hover:bg-panel-2">
              Run the pipeline simulation
            </Link>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm text-ink-2 hover:text-ink">
              <GitHubIcon className="size-4" /> Repository
            </a>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section aria-label="Repository statistics" className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {REPO_STATS.map((s) => (
          <Card key={s.label} className="p-4">
            <div className="text-2xl font-semibold text-ink tabular-nums">{s.value}</div>
            <div className="mt-0.5 text-[13px] font-medium text-ink-2">{s.label}</div>
            <div className="mt-1 text-[11px] text-ink-3">{s.detail}</div>
          </Card>
        ))}
      </section>

      {/* Implementations */}
      <section className="mb-10 grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col">
          <CardHeader title="Terraform" subtitle="terraform/stage · terraform/prod" icon={<TerraformIcon className="size-5 text-terraform" />} action={<SourceBadge kind="repo" path="terraform/" />} />
          <div className="flex-1 space-y-2 px-5 py-4 text-sm text-ink-2">
            <p>Two independent root modules with hand-written backends. State lives in per-environment S3 buckets with DynamoDB locking, bootstrapped by a script.</p>
            <p className="text-xs text-ink-3">
              CI: Terraform {REPO_META.terraformVersionCi} · required_version {REPO_META.requiredVersion}
            </p>
          </div>
          <Link href="/terraform" className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-ink-2 hover:text-ink">
            {TERRAFORM_COMMANDS.length} commands + simulator <ArrowRight className="size-4" />
          </Link>
        </Card>
        <Card className="flex flex-col">
          <CardHeader title="Terragrunt" subtitle="root terragrunt.hcl + modules/s3-bucket" icon={<TerragruntIcon className="size-5 text-terragrunt" />} action={<SourceBadge kind="repo" path="terragrunt/" />} />
          <div className="flex-1 space-y-2 px-5 py-4 text-sm text-ink-2">
            <p>One root config generates backend and provider files for each environment; resource code lives once in a shared module. State bucket is created automatically.</p>
            <p className="text-xs text-ink-3">CI: Terragrunt {REPO_META.terragruntVersionCi}</p>
          </div>
          <Link href="/compare" className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-ink-2 hover:text-ink">
            Compare with raw Terraform <ArrowRight className="size-4" />
          </Link>
        </Card>
        <Card className="flex flex-col">
          <CardHeader title="GitHub Actions" subtitle="terraform-pipeline.yml · terragrunt-pipeline.yml" icon={<GitHubIcon className="size-5 text-ink" />} action={<SourceBadge kind="repo" path=".github/workflows" />} />
          <div className="flex-1 space-y-2 px-5 py-4 text-sm text-ink-2">
            <p>Pull requests run init → fmt → validate → plan; pushes to {REPO_META.sourceBranch} run apply for both environments in a matrix.</p>
            <p className="text-xs text-ink-3">Hardened demonstration examples add OIDC, scanners and approval gates.</p>
          </div>
          <Link href="/github-actions" className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-ink-2 hover:text-ink">
            Explore workflows <ArrowRight className="size-4" />
          </Link>
        </Card>
      </section>

      {/* Lifecycle strip */}
      <section className="mb-10">
        <SectionTitle title="Terraform lifecycle" description="Every change moves through three stages. Open the lifecycle to explore each stage's tools." />
        <div className="grid gap-3 md:grid-cols-3">
          {LIFECYCLE.map((s, i) => (
            <Link key={s.id} href="/lifecycle" className="group relative rounded-xl border border-line bg-panel/70 p-4 transition hover:border-line-strong">
              <div className="absolute inset-x-0 top-0 h-0.5 rounded-t-xl" style={{ background: s.color }} />
              <div className="mb-2 flex items-center justify-between">
                <Badge tone={STAGE_TONE[s.id]}>
                  {i + 1}. {s.title}
                </Badge>
                <ArrowRight className="size-4 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink" />
              </div>
              <p className="text-[13px] text-ink-2">{s.subtitle}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {s.tools.slice(0, 6).map((t) => (
                  <span key={t.id} className="rounded border border-line bg-bg/50 px-1.5 py-0.5 text-[11px] text-ink-2">
                    {t.name}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Tools inventory */}
      <section className="mb-10 grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Security & quality toolchain" subtitle={`${TOOLS.length} tools by category and repository status`} icon={<ShieldCheck className="size-5 text-security" />} action={<Link href="/tools" className="text-xs text-ink-2 hover:text-ink">All tools →</Link>} />
          <div className="px-5 py-4">
            <ToolInventoryChart />
          </div>
        </Card>
        <Card>
          <CardHeader title="Active in the repository" subtitle="Wired into pre-commit or GitHub Actions" icon={<Lock className="size-5 text-deploy" />} />
          <ul className="divide-y divide-line">
            {implemented.map((t) => (
              <li key={t.slug}>
                <Link href={`/tools/${t.slug}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-elevated/40">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink">{t.name}</div>
                    <div className="truncate text-xs text-ink-3">{t.tagline}</div>
                  </div>
                  <StatusBadge status={t.status} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="border-t border-line px-5 py-3 text-xs text-ink-3">
            Pipeline model: {PIPELINE.length} stages, {mandatory} mandatory. <Link href="/pipeline" className="text-ink-2 underline-offset-2 hover:underline">See the pipeline →</Link>
          </div>
        </Card>
      </section>

      {/* Cloud targets + review notes */}
      <section className="mb-10 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-ink">Cloud targets</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-lg border border-aws/30 bg-aws/[0.05] p-3">
              <AwsIcon className="mt-0.5 size-6 text-aws" />
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  AWS <StatusBadge status="implemented" />
                </div>
                <p className="mt-0.5 text-[13px] text-ink-2">S3 bucket with versioning, SSE-S3 encryption and a public-access block, deployed per environment. State in S3 + DynamoDB.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg border border-azure/30 bg-azure/[0.05] p-3">
              <AzureIcon className="mt-0.5 size-6 text-azure" />
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  Azure <Badge>Documented target · not implemented</Badge>
                </div>
                <p className="mt-0.5 text-[13px] text-ink-2">Listed in the reference Tools Workflow. There is no Azure code in {REPO_META.sourceBranch}; the Azure OIDC workflow on the GitHub Actions page is a demonstration.</p>
              </div>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-ink">Improvement opportunities</h3>
            <Link href="/github-actions#review" className="text-xs text-ink-2 hover:text-ink">
              Details →
            </Link>
          </div>
          <ul className="space-y-2">
            {REVIEW_NOTES.slice(0, 4).map((n) => (
              <li key={n.title} className="flex items-start gap-2 text-[13px]">
                <TriangleAlert className={n.severity === "high" ? "mt-0.5 size-4 shrink-0 text-serious" : "mt-0.5 size-4 shrink-0 text-warn"} />
                <span>
                  <span className="font-medium text-ink">{n.title}</span>
                  <span className="ml-1.5 text-[11px] text-ink-3 uppercase">{n.severity}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* Navigation */}
      <section>
        <SectionTitle title="Explore the platform" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {NAV.filter((n) => n.href !== "/").map((n) => (
            <Link key={n.href} href={n.href} className="group rounded-xl border border-line bg-panel/70 p-4 transition hover:border-line-strong hover:bg-panel">
              <div className="mb-2 flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg" style={{ background: `color-mix(in oklab, ${n.accent} 16%, transparent)`, color: n.accent }}>
                  <NavIcon name={n.icon} className="size-4" />
                </span>
                <span className="font-medium text-ink">{n.label}</span>
              </div>
              <p className="text-[13px] text-ink-2">{n.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
