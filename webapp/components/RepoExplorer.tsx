"use client";

import { ChevronRight, ExternalLink, FileCode2, Folder, FolderOpen } from "lucide-react";
import { useState } from "react";
import { repoFiles, type RepoFilePath } from "@/data/generated/repo-files";
import { REPO_TREE, type TreeNode } from "@/data/repo";
import { useHash } from "@/hooks/useHash";
import { repoBlobUrl, repoTreeUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { SourceBadge } from "@/components/ui/SourceBadge";

const isSnap = (p: string): p is RepoFilePath => p in repoFiles;

function Node({ node, depth, selected, onSelect }: { node: TreeNode; depth: number; selected: string; onSelect: (p: string) => void }) {
  const [open, setOpen] = useState(depth < 1 || selected.startsWith(node.path));
  if (node.kind === "dir") {
    return (
      <li>
        <button type="button" onClick={() => (node.children ? setOpen((o) => !o) : window.open(repoTreeUrl(node.path), "_blank", "noopener"))} className="flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-[13px] text-ink-2 hover:bg-elevated/60 hover:text-ink" style={{ paddingLeft: 8 + depth * 14 }}>
          {node.children ? <ChevronRight className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-90")} /> : <span className="w-3.5" />}
          {open && node.children ? <FolderOpen className="size-4 shrink-0 text-aws" /> : <Folder className="size-4 shrink-0 text-aws" />}
          <span className="truncate">{node.name}</span>
          {node.note && <span className="ml-auto truncate pl-2 text-[10.5px] text-ink-3">{node.note}</span>}
        </button>
        {open && node.children && (
          <ul>
            {node.children.map((c) => (
              <Node key={c.path} node={c} depth={depth + 1} selected={selected} onSelect={onSelect} />
            ))}
          </ul>
        )}
      </li>
    );
  }
  const snap = isSnap(node.path);
  return (
    <li>
      <button
        type="button"
        onClick={() => (snap ? onSelect(node.path) : window.open(repoBlobUrl(node.path), "_blank", "noopener"))}
        className={cn("flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-[13px] hover:bg-elevated/60", selected === node.path ? "bg-elevated text-ink" : "text-ink-2")}
        style={{ paddingLeft: 8 + depth * 14 + 18 }}
      >
        <FileCode2 className="size-4 shrink-0 text-ink-3" />
        <span className="truncate font-mono text-[12px]">{node.name}</span>
        {!snap && <ExternalLink className="size-3 shrink-0 text-ink-3" />}
        {node.note && <span className="ml-auto truncate pl-2 text-[10.5px] text-ink-3">{node.note}</span>}
      </button>
    </li>
  );
}

export function RepoExplorer() {
  const [hash, setHash] = useHash();
  const selected: RepoFilePath = isSnap(hash) ? hash : "terragrunt/terragrunt.hcl";
  const file = repoFiles[selected];
  return (
    <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="rounded-xl border border-line bg-panel/70 p-2">
        <div className="px-2 py-1.5 text-xs font-semibold tracking-wider text-ink-3 uppercase">KNIGHT @ K_Test_2</div>
        <ul>
          {REPO_TREE.map((n) => (
            <Node key={n.path} node={n} depth={0} selected={selected} onSelect={setHash} />
          ))}
        </ul>
      </div>
      <div className="min-w-0">
        <CodeBlock code={file.content} lang={file.language} title={`${file.path} · ${file.lines} lines`} badge={<SourceBadge kind="repo" path={file.path} />} maxHeight="44rem" />
      </div>
    </div>
  );
}
