import { ExternalLink, FlaskConical, GitBranch, MonitorPlay } from "lucide-react";
import { repoBlobUrl, SOURCE_BRANCH } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * Provenance marker. Every code sample / output in the app carries one:
 *  - repo:  verbatim from the KNIGHT repository (links to the file on K_Test_2)
 *  - docs:  taken from the repository's Markdown documentation
 *  - demo:  a demonstration example written for this app (NOT in the repo)
 *  - sim:   simulated output – illustrative, not a real scan or deployment
 */
export function SourceBadge({ kind, path, className }: { kind: "repo" | "docs" | "demo" | "sim"; path?: string; className?: string }) {
  const base = "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium leading-4 whitespace-nowrap";
  if ((kind === "repo" || kind === "docs") && path) {
    return (
      <a
        href={repoBlobUrl(path)}
        target="_blank"
        rel="noreferrer"
        title={`Open ${path} on ${SOURCE_BRANCH}`}
        className={cn(base, kind === "repo" ? "border-deploy/40 bg-deploy/10 text-deploy hover:bg-deploy/20" : "border-azure/40 bg-azure/10 text-azure hover:bg-azure/20", className)}
      >
        <GitBranch className="size-3" />
        {kind === "repo" ? "From repo" : "From docs"}
        <ExternalLink className="size-2.5 opacity-70" />
      </a>
    );
  }
  if (kind === "sim") {
    return (
      <span className={cn(base, "border-warn/40 bg-warn/10 text-warn", className)} title="Simulated, illustrative output – not a real scan or deployment">
        <MonitorPlay className="size-3" /> Simulated output
      </span>
    );
  }
  return (
    <span className={cn(base, "border-line-strong bg-elevated text-ink-2", className)} title="Demonstration example – not part of the KNIGHT repository">
      <FlaskConical className="size-3" /> Demonstration example
    </span>
  );
}

export function SimulatedNotice({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start gap-2 rounded-lg border border-warn/30 bg-warn/[0.06] px-3 py-2 text-xs text-ink-2", className)}>
      <MonitorPlay className="mt-0.5 size-3.5 shrink-0 text-warn" />
      <p>
        <span className="font-semibold text-warn">Simulation.</span>{" "}
        {children ?? "Outputs are illustrative and generated in your browser. Nothing is executed and no cloud resources are created."}
      </p>
    </div>
  );
}
