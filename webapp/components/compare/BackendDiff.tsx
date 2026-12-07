import { repoFiles } from "@/data/generated/repo-files";
import { highlight } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { SourceBadge } from "@/components/ui/SourceBadge";

type Row = { l: string; r: string; diff: boolean };

function Side({ title, path, side, rows }: { title: string; path: string; side: "l" | "r"; rows: Row[] }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-line bg-[#0b1019]">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-panel-2/70 px-3 py-1.5">
        <span className="font-mono text-xs text-ink-2">{title}</span>
        <SourceBadge kind="repo" path={path} />
      </div>
      <pre className="overflow-x-auto py-2 font-mono text-[12px] leading-[1.6]">
        {rows.map((row, i) => (
          <div key={i} className={cn("flex px-3", row.diff && (side === "l" ? "bg-critical/10" : "bg-good/10"))}>
            <span className="mr-3 w-5 shrink-0 text-right text-ink-3/60 select-none">{i + 1}</span>
            <span className="mr-2 w-2 shrink-0 select-none text-ink-3">{row.diff ? (side === "l" ? "-" : "+") : " "}</span>
            <span className="whitespace-pre text-ink">{highlight(side === "l" ? row.l : row.r, "hcl")[0]}</span>
          </div>
        ))}
      </pre>
    </div>
  );
}

/** Line-aligned diff of the two hand-written backend.tf files (same line count in the repo). */
export function BackendDiff() {
  const a = repoFiles["terraform/stage/backend.tf"].content.trimEnd().split("\n");
  const b = repoFiles["terraform/prod/backend.tf"].content.trimEnd().split("\n");
  const len = Math.max(a.length, b.length);
  const rows = Array.from({ length: len }, (_, i) => ({ l: a[i] ?? "", r: b[i] ?? "", diff: (a[i] ?? "") !== (b[i] ?? "") }));
  const changed = rows.filter((r) => r.diff).length;
  const same = len - changed;

  return (
    <div className="rounded-2xl border border-line bg-panel/70 p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-ink">The duplication, measured: stage vs prod backend.tf</h3>
        <span className="text-sm text-ink-2">
          <b className="text-ink">{same}</b> identical lines · <b className="text-ink">{changed}</b> differ
        </span>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Side title="terraform/stage/backend.tf" path="terraform/stage/backend.tf" side="l" rows={rows} />
        <Side title="terraform/prod/backend.tf" path="terraform/prod/backend.tf" side="r" rows={rows} />
      </div>
      <p className="mt-3 text-xs text-ink-3">Terraform backend blocks can&apos;t use variables, so each environment repeats the whole block to change three values. Terragrunt derives them from one remote_state block and the folder path.</p>
    </div>
  );
}
