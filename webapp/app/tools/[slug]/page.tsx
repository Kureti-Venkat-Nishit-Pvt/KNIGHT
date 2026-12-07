import { ArrowLeft, ArrowRight, BookOpen, CircleCheck, CircleMinus, ExternalLink, Workflow } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/tools/StatusBadge";
import { ToolDemo } from "@/components/tools/ToolDemo";
import { Card } from "@/components/ui/Card";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { CopyButton } from "@/components/ui/CopyButton";
import { PageHeader, SectionTitle } from "@/components/ui/PageHeader";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { TOOLS, toolBySlug } from "@/data/tools";
import { workflowBySlug } from "@/data/workflows";
import { Badge } from "@/components/ui/Badge";

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tool = toolBySlug(slug);
  return { title: tool ? `${tool.name} · Tools` : "Tool", description: tool?.tagline };
}

function Section({ n, title, children, id }: { n: number; title: string; children: React.ReactNode; id?: string }) {
  return (
    <Card className="scroll-mt-20 p-5" id={id}>
      <div className="mb-3 flex items-center gap-2">
        <span className="grid size-6 place-items-center rounded-md bg-elevated font-mono text-[11px] text-ink-2">{n}</span>
        <h2 className="font-semibold text-ink">{title}</h2>
      </div>
      {children}
    </Card>
  );
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = toolBySlug(slug);
  if (!tool) notFound();
  const idx = TOOLS.findIndex((t) => t.slug === slug);
  const prev = TOOLS[(idx - 1 + TOOLS.length) % TOOLS.length];
  const next = TOOLS[(idx + 1) % TOOLS.length];
  const wf = workflowBySlug(slug);

  return (
    <>
      <Link href="/tools" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" /> All tools
      </Link>
      <PageHeader
        eyebrow={tool.category}
        title={tool.name}
        description={tool.tagline}
        actions={
          <>
            <a href={tool.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm text-ink-2 hover:text-ink">
              Official site <ExternalLink className="size-3.5" />
            </a>
            {wf && (
              <Link href={`/workflows#${tool.slug}`} className="inline-flex items-center gap-1.5 rounded-lg border border-plan/40 bg-plan/10 px-3 py-1.5 text-sm text-plan hover:bg-plan/20">
                <Workflow className="size-3.5" /> Workflow
              </Link>
            )}
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <StatusBadge status={tool.status} />
          <span className="text-ink-2">{tool.statusDetail}</span>
          {tool.docsPath && <SourceBadge kind="docs" path={tool.docsPath} />}
        </div>
      </PageHeader>

      <section className="mb-8">
        <ToolDemo slug={tool.slug} />
      </section>

      <SectionTitle title={`${tool.name} reference`} description="Ten things to know before adding it to a Terraform pipeline." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Section n={1} title="What it does">
          <p className="text-sm leading-relaxed text-ink-2">{tool.what}</p>
        </Section>
        <Section n={2} title="Why we need it">
          <p className="text-sm leading-relaxed text-ink-2">{tool.why}</p>
        </Section>
        <Section n={3} title="Installation">
          <ul className="space-y-2">
            {tool.install.map((i) => (
              <li key={i.platform}>
                <div className="mb-1 text-[11px] text-ink-3">{i.platform}</div>
                <div className="flex items-center gap-2 rounded-md border border-line bg-bg/60 px-2.5 py-1.5">
                  <code className="flex-1 overflow-x-auto font-mono text-[12px] whitespace-nowrap text-ink">{i.command}</code>
                  <CopyButton text={i.command} label="" className="px-1.5" />
                </div>
              </li>
            ))}
          </ul>
        </Section>
        <Section n={4} title="Common commands & variations" id="commands">
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
            {tool.commands.map((c) => (
              <li key={c.command} className="flex items-center gap-3 bg-bg/30 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <code className="block truncate font-mono text-[12px] text-ink" title={c.command}>
                    {c.command}
                  </code>
                  <div className="text-[11px] text-ink-3">{c.purpose}</div>
                </div>
                <CopyButton text={c.command} label="" className="px-1.5" />
              </li>
            ))}
          </ul>
        </Section>
        <Section n={5} title="Example usage">
          <CodeBlock code={tool.example.command} lang="bash" showLineNumbers={false} title="command" />
        </Section>
        <Section n={6} title="Expected output">
          <CodeBlock code={tool.example.output} lang="console" showLineNumbers={false} title="stdout" badge={<SourceBadge kind="sim" />} maxHeight="20rem" />
        </Section>
        <Section n={7} title="Advantages">
          <ul className="space-y-1.5">
            {tool.advantages.map((a) => (
              <li key={a} className="flex gap-2 text-sm text-ink-2">
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-deploy" /> {a}
              </li>
            ))}
          </ul>
        </Section>
        <Section n={8} title="Limitations">
          <ul className="space-y-1.5">
            {tool.limitations.map((a) => (
              <li key={a} className="flex gap-2 text-sm text-ink-2">
                <CircleMinus className="mt-0.5 size-4 shrink-0 text-serious" /> {a}
              </li>
            ))}
          </ul>
        </Section>
        <Section n={9} title="When to use it in a Terraform workflow">
          <p className="text-sm leading-relaxed text-ink-2">{tool.whenInWorkflow}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={`/pipeline#${tool.slug === "checkov" || tool.slug === "tfsec" || tool.slug === "terrascan" ? "iac-sec" : tool.slug === "opa" || tool.slug === "conftest" ? "policy" : tool.slug}`} className="text-xs text-plan hover:underline">
              See it in the end-to-end pipeline →
            </Link>
          </div>
        </Section>
        <Section n={10} title="Integration with GitHub Actions">
          <CodeBlock code={tool.gha} lang="yaml" title="workflow step" badge={tool.ghaSource === "repo" ? <SourceBadge kind="repo" path=".github/workflows/terragrunt-pipeline.yml" /> : <SourceBadge kind="demo" />} />
          <p className="mt-2 text-[11.5px] text-ink-3">Pin third-party actions to a full commit SHA in production workflows.</p>
        </Section>
      </div>

      <nav className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5" aria-label="Tool navigation">
        <Link href={`/tools/${prev.slug}`} className="group inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink">
          <ArrowLeft className="size-4" /> <span className="hidden sm:inline">{prev.name}</span>
        </Link>
        <Badge>
          <BookOpen className="size-3" /> {idx + 1} / {TOOLS.length}
        </Badge>
        <Link href={`/tools/${next.slug}`} className="group inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink">
          <span className="hidden sm:inline">{next.name}</span> <ArrowRight className="size-4" />
        </Link>
      </nav>
    </>
  );
}
