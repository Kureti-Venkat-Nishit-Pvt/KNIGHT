"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { NAV } from "@/data/navigation";
import { REPO_URL, SOURCE_BRANCH } from "@/lib/site";
import { cn } from "@/lib/utils";
import { GitHubIcon } from "@/components/ui/BrandIcons";
import { NavIcon } from "./NavIcon";
import { SearchPalette } from "./SearchPalette";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({ pathname, onNavigate, onSearch }: { pathname: string; onNavigate?: () => void; onSearch: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <Link href="/" onClick={onNavigate} className="flex items-center gap-3 px-5 pt-5 pb-4">
        <div className="relative grid size-9 place-items-center rounded-lg border border-terraform/40 bg-gradient-to-br from-terraform/30 to-terragrunt/20">
          <span className="text-lg" aria-hidden>
            ⚔️
          </span>
        </div>
        <div>
          <div className="text-[15px] font-semibold tracking-wide text-ink">KNIGHT</div>
          <div className="text-[11px] text-ink-3">Terraform · DevSecOps</div>
        </div>
      </Link>

      <button
        type="button"
        onClick={onSearch}
        className="mx-4 mb-4 flex items-center gap-2 rounded-lg border border-line bg-panel-2/70 px-3 py-2 text-left text-xs text-ink-3 transition hover:border-line-strong hover:text-ink-2"
      >
        <Search className="size-3.5" />
        <span className="flex-1">Search…</span>
        <kbd className="rounded border border-line-strong px-1 font-mono text-[10px]">Ctrl K</kbd>
      </button>

      <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn("group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors", active ? "bg-elevated text-ink" : "text-ink-2 hover:bg-elevated/50 hover:text-ink")}
            >
              {active && <motion.span layoutId="nav-active" className="absolute inset-y-1.5 left-0 w-0.5 rounded-full" style={{ background: item.accent }} />}
              <NavIcon name={item.icon} className="size-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="m-4 rounded-lg border border-line bg-panel-2/60 p-3 text-xs">
        <a href={REPO_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-ink-2 hover:text-ink">
          <GitHubIcon className="size-4" />
          <span className="truncate">Kureti-Venkat-Nishit-Pvt/KNIGHT</span>
        </a>
        <div className="mt-2 flex items-center gap-1.5 text-ink-3">
          <span className="size-1.5 rounded-full bg-deploy" />
          Content from <span className="font-mono text-ink-2">{SOURCE_BRANCH}</span>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
      if (e.key === "/" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const current = NAV.find((n) => isActive(pathname, n.href));

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-panel/70 backdrop-blur lg:block">
        <SidebarContent pathname={pathname} onSearch={() => setSearchOpen(true)} />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur lg:hidden">
        <button type="button" aria-label="Open navigation" onClick={() => setMobileOpen(true)} className="rounded-md p-1.5 text-ink-2 hover:bg-elevated">
          <Menu className="size-5" />
        </button>
        <span className="font-semibold">⚔️ KNIGHT</span>
        <span className="truncate text-sm text-ink-3">{current?.short}</span>
        <button type="button" aria-label="Search" onClick={() => setSearchOpen(true)} className="ml-auto rounded-md p-1.5 text-ink-2 hover:bg-elevated">
          <Search className="size-5" />
        </button>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-line bg-panel lg:hidden"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute top-5 right-4 rounded-md p-1 text-ink-3 hover:bg-elevated">
                <X className="size-5" />
              </button>
              <SidebarContent pathname={pathname} onNavigate={() => setMobileOpen(false)} onSearch={() => { setMobileOpen(false); setSearchOpen(true); }} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</div>
        <footer className="mx-auto max-w-[1400px] px-4 pb-8 text-xs text-ink-3 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-2 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p>KNIGHT learning platform · Content derived from the KNIGHT repository ({SOURCE_BRANCH}). Simulations run in your browser – nothing is executed or deployed.</p>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-ink">
              <GitHubIcon className="size-3.5" /> Source
            </a>
          </div>
        </footer>
      </main>

      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
