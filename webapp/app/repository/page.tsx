import type { Metadata } from "next";
import { RepoExplorer } from "@/components/RepoExplorer";
import { Card } from "@/components/ui/Card";
import { PageHeader, SectionTitle } from "@/components/ui/PageHeader";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { AWS_RESOURCES, BUCKET_NAMES, DOCS, STATE_BACKENDS } from "@/data/repo";

export const metadata: Metadata = { title: "Repository Explorer" };

export default function RepositoryPage() {
  return (
    <>
      <PageHeader
        eyebrow="Repository explorer"
        title="The files behind this platform"
        description="Browse the real Terraform, Terragrunt, workflow and script files this application is built from. Content is snapshotted from K_Test_2 by webapp/scripts/sync-repo.mjs – infrastructure code stays untouched outside webapp/."
      />
      <RepoExplorer />

      <section className="mt-10 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-ink">AWS resources per environment</h3>
          <ul className="space-y-2">
            {AWS_RESOURCES.map((r) => (
              <li key={r.type} className="rounded-lg border border-line bg-bg/40 px-3 py-2">
                <div className="font-mono text-[12px] text-ink">
                  {r.type}.{r.name}
                </div>
                <div className="text-xs text-ink-3">{r.purpose}</div>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-terraform/30 p-2">
              <div className="mb-1 font-semibold text-[#c4b5fd]">Raw Terraform buckets</div>
              <div className="font-mono text-ink-2">{BUCKET_NAMES.terraform.stage}</div>
              <div className="font-mono text-ink-2">{BUCKET_NAMES.terraform.prod}</div>
            </div>
            <div className="rounded-lg border border-terragrunt/30 p-2">
              <div className="mb-1 font-semibold text-terragrunt">Terragrunt buckets</div>
              <div className="font-mono text-ink-2">{BUCKET_NAMES.terragrunt.stage}</div>
              <div className="font-mono text-ink-2">{BUCKET_NAMES.terragrunt.prod}</div>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-ink">Remote state backends</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left text-ink-3">
                <tr>
                  <th className="py-1 pr-3 font-medium">Impl.</th>
                  <th className="py-1 pr-3 font-medium">Env</th>
                  <th className="py-1 pr-3 font-medium">Bucket</th>
                  <th className="py-1 pr-3 font-medium">Key</th>
                  <th className="py-1 font-medium">Lock table</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono text-ink-2">
                {(["terraform", "terragrunt"] as const).flatMap((impl) =>
                  STATE_BACKENDS[impl].map((b) => (
                    <tr key={impl + b.env}>
                      <td className="py-1.5 pr-3 font-sans">{impl}</td>
                      <td className="py-1.5 pr-3">{b.env}</td>
                      <td className="py-1.5 pr-3">{b.bucket}</td>
                      <td className="py-1.5 pr-3">{b.key}</td>
                      <td className="py-1.5">{b.lock}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <section className="mt-10">
        <SectionTitle title="Documentation in the repository" description="The guides this platform's content is based on." />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {DOCS.map((d) => (
            <Card key={d.path} className="flex flex-col p-4">
              <div className="mb-1 font-medium text-ink">{d.title}</div>
              <p className="mb-3 flex-1 text-[13px] text-ink-2">{d.summary}</p>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] text-ink-3">{d.path}</span>
                <SourceBadge kind="docs" path={d.path} />
              </div>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
