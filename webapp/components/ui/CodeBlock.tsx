import { FileCode2 } from "lucide-react";
import type { ReactNode } from "react";
import { highlight, type Lang } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { CopyButton } from "./CopyButton";

export function CodeBlock({
  code,
  lang = "text",
  title,
  badge,
  className,
  maxHeight = "28rem",
  showLineNumbers = true,
  highlightLines = [],
  copy = true,
}: {
  code: string;
  lang?: Lang;
  title?: ReactNode;
  badge?: ReactNode;
  className?: string;
  maxHeight?: string;
  showLineNumbers?: boolean;
  highlightLines?: number[];
  copy?: boolean;
}) {
  const lines = highlight(code, lang);
  const hl = new Set(highlightLines);
  return (
    <div className={cn("overflow-hidden rounded-lg border border-line bg-[#0b1019]", className)}>
      {(title || copy || badge) && (
        <div className="flex items-center justify-between gap-2 border-b border-line bg-panel-2/70 px-3 py-1.5">
          <div className="flex min-w-0 items-center gap-2 text-xs text-ink-2">
            <FileCode2 className="size-3.5 shrink-0 text-ink-3" />
            <span className="truncate font-mono">{title ?? lang}</span>
            {badge}
          </div>
          {copy ? <CopyButton text={code} /> : null}
        </div>
      )}
      <pre className="overflow-auto py-3 text-[12.5px] leading-[1.6]" style={{ maxHeight }}>
        <code className="block min-w-max font-mono">
          {lines.map((tokens, i) => (
            <div key={i} className={cn("flex px-3", hl.has(i + 1) && "bg-plan/10 shadow-[inset_2px_0_0_var(--color-plan)]")}>
              {showLineNumbers ? <span className="mr-4 inline-block w-7 shrink-0 select-none text-right text-ink-3/60">{i + 1}</span> : null}
              <span className="whitespace-pre text-ink">{tokens.length ? tokens : " "}</span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
