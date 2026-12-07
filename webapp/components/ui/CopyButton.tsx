"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function CopyButton({ text, className, label = "Copy" }: { text: string; className?: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Copied" : label}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-line-strong bg-elevated/80 px-2 py-1 text-[11px] text-ink-2 transition hover:border-plan/50 hover:text-ink",
        className,
      )}
    >
      {copied ? <Check className="size-3.5 text-deploy" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}
