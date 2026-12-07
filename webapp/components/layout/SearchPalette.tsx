"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CornerDownLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { search, type SearchEntry } from "@/lib/search";
import { cn } from "@/lib/utils";

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => search(query), [query]);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(t);
    }
  }, [open]);

  function go(entry: SearchEntry | undefined) {
    if (!entry) return;
    onClose();
    setQuery("");
    setActive(0);
    router.push(entry.href);
    // pushState doesn't fire hashchange – notify useHash() listeners explicitly
    window.setTimeout(() => window.dispatchEvent(new Event("knight:hash")), 60);
  }

  const grouped = useMemo(() => {
    const map = new Map<string, { entry: SearchEntry; index: number }[]>();
    results.forEach((entry, index) => {
      const list = map.get(entry.group) ?? [];
      list.push({ entry, index });
      map.set(entry.group, list);
    });
    return [...map.entries()];
  }, [results]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search tools and commands"
            initial={{ y: -12, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -12, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-line-strong bg-panel shadow-2xl shadow-black/50"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 text-ink-3" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActive((a) => Math.min(a + 1, results.length - 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActive((a) => Math.max(a - 1, 0));
                  } else if (e.key === "Enter") {
                    go(results[active]);
                  } else if (e.key === "Escape") {
                    onClose();
                  }
                }}
                placeholder="Search tools, commands, workflows… (try “sarif”, “plan”, “oidc”)"
                className="h-12 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-3 focus:outline-none"
              />
              <kbd className="rounded border border-line-strong px-1.5 py-0.5 font-mono text-[10px] text-ink-3">ESC</kbd>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-ink-3">No matches for “{query}”.</p>
              ) : (
                grouped.map(([group, items]) => (
                  <div key={group} className="mb-2">
                    <div className="px-3 py-1.5 text-[10.5px] font-semibold tracking-wider text-ink-3 uppercase">{group}</div>
                    {items.map(({ entry, index }) => (
                      <button
                        key={entry.id}
                        type="button"
                        onMouseEnter={() => setActive(index)}
                        onClick={() => go(entry)}
                        className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left", index === active ? "bg-elevated" : "hover:bg-elevated/60")}
                      >
                        <div className="min-w-0 flex-1">
                          <div className={cn("truncate text-sm text-ink", entry.group.includes("command") && "font-mono text-[13px]")}>{entry.title}</div>
                          <div className="truncate text-xs text-ink-3">{entry.subtitle}</div>
                        </div>
                        {index === active && <CornerDownLeft className="size-3.5 text-ink-3" />}
                      </button>
                    ))}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
