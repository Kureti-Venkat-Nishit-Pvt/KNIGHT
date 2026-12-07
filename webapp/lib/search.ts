import { NAV } from "@/data/navigation";
import { PIPELINE } from "@/data/pipeline";
import { TERRAFORM_COMMANDS } from "@/data/terraform-commands";
import { TOOLS } from "@/data/tools";
import { WORKFLOWS } from "@/data/workflows";

export interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  group: "Pages" | "Tools" | "Terraform commands" | "Tool commands" | "Workflows" | "Pipeline stages";
  haystack: string;
}

function build(): SearchEntry[] {
  const out: SearchEntry[] = [];
  for (const n of NAV) out.push({ id: `page-${n.href}`, title: n.label, subtitle: n.description, href: n.href, group: "Pages", haystack: `${n.label} ${n.description}` });
  for (const t of TOOLS) {
    out.push({ id: `tool-${t.slug}`, title: t.name, subtitle: `${t.category} · ${t.tagline}`, href: `/tools/${t.slug}`, group: "Tools", haystack: `${t.name} ${t.category} ${t.tagline} ${t.keywords.join(" ")} ${t.what}` });
    for (const c of t.commands) out.push({ id: `tc-${t.slug}-${c.command}`, title: c.command, subtitle: `${t.name} · ${c.purpose}`, href: `/tools/${t.slug}#commands`, group: "Tool commands", haystack: `${c.command} ${c.purpose} ${t.name}` });
  }
  for (const c of TERRAFORM_COMMANDS) {
    out.push({ id: `cmd-${c.id}`, title: c.name, subtitle: c.summary, href: `/terraform#cmd-${c.id}`, group: "Terraform commands", haystack: `${c.name} ${c.summary} ${c.description} ${c.variations.map((v) => v.command).join(" ")}` });
  }
  for (const w of WORKFLOWS) out.push({ id: `wf-${w.slug}`, title: w.title, subtitle: w.summary, href: `/workflows#${w.slug}`, group: "Workflows", haystack: `${w.title} ${w.summary}` });
  for (const s of PIPELINE) out.push({ id: `ps-${s.id}`, title: s.label, subtitle: `${s.phase} · ${s.description}`, href: `/pipeline#${s.id}`, group: "Pipeline stages", haystack: `${s.label} ${s.phase} ${s.description} ${s.command}` });
  return out;
}

export const SEARCH_INDEX = build();

export function search(query: string, limit = 40): SearchEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return SEARCH_INDEX.filter((e) => e.group === "Pages" || e.group === "Tools").slice(0, limit);
  const terms = q.split(/\s+/);
  const scored: { e: SearchEntry; score: number }[] = [];
  for (const e of SEARCH_INDEX) {
    const hay = e.haystack.toLowerCase();
    const title = e.title.toLowerCase();
    if (!terms.every((t) => hay.includes(t) || title.includes(t))) continue;
    let score = 0;
    if (title === q) score += 100;
    if (title.startsWith(q)) score += 50;
    if (title.includes(q)) score += 25;
    if (e.group === "Tools" || e.group === "Pages") score += 10;
    if (e.group === "Terraform commands") score += 8;
    scored.push({ e, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.e);
}
