"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { STATUS_META, type RepoStatus } from "@/data/repo";
import { TOOL_CATEGORIES, TOOLS } from "@/data/tools";

// Validated categorical order (dark surface #111722): series-1, series-2, series-3.
const SERIES: { key: RepoStatus; color: string }[] = [
  { key: "implemented", color: "#00a888" },
  { key: "documented", color: "#338ced" },
  { key: "reference", color: "#e76624" },
];

const SHORT: Record<string, string> = {
  "Code & Secret Security": "Code & secrets",
  "Infrastructure Security": "IaC security",
  "Policy Enforcement": "Policy",
  "Container Security": "Containers",
  "Cloud Security": "Cloud posture",
  "Kubernetes Security": "Kubernetes",
  "Documentation & Code Quality": "Docs & quality",
  "Infrastructure Management": "IaC management",
};

export function ToolInventoryChart() {
  const [table, setTable] = useState(false);
  const data = TOOL_CATEGORIES.map((c) => {
    const inCat = TOOLS.filter((t) => t.category === c);
    return {
      category: SHORT[c] ?? c,
      full: c,
      implemented: inCat.filter((t) => t.status === "implemented").length,
      documented: inCat.filter((t) => t.status === "documented").length,
      reference: inCat.filter((t) => t.status === "reference").length,
      tools: inCat.map((t) => t.name).join(", "),
    };
  });

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2" aria-label="Legend">
          {SERIES.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
              {STATUS_META[s.key].label} ({TOOLS.filter((t) => t.status === s.key).length})
            </span>
          ))}
        </div>
        <button type="button" onClick={() => setTable((t) => !t)} className="rounded-md border border-line px-2 py-1 text-xs text-ink-2 hover:text-ink">
          {table ? "Show chart" : "Show table"}
        </button>
      </div>
      {table ? (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-xs tabular-nums">
            <thead className="bg-panel-2 text-left text-ink-3">
              <tr>
                <th className="px-3 py-1.5 font-medium">Category</th>
                {SERIES.map((s) => (
                  <th key={s.key} className="px-3 py-1.5 font-medium">
                    {STATUS_META[s.key].label}
                  </th>
                ))}
                <th className="px-3 py-1.5 font-medium">Tools</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-ink-2">
              {data.map((d) => (
                <tr key={d.full}>
                  <td className="px-3 py-1.5 text-ink">{d.full}</td>
                  <td className="px-3 py-1.5">{d.implemented}</td>
                  <td className="px-3 py-1.5">{d.documented}</td>
                  <td className="px-3 py-1.5">{d.reference}</td>
                  <td className="px-3 py-1.5">{d.tools}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }} barCategoryGap={6}>
              <CartesianGrid stroke="#303030" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fill: "#9c9c9c", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="category" width={112} tick={{ fill: "#a3adbf", fontSize: 11 }} axisLine={{ stroke: "#474747" }} tickLine={false} />
              <Tooltip
                cursor={{ fill: "rgb(255 255 255 / 0.04)" }}
                contentStyle={{ background: "#161d2b", border: "1px solid #2f3a50", borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: "#e6eaf2" }}
                itemStyle={{ color: "#a3adbf" }}
                labelFormatter={(_, p) => {
                  const row = p?.[0]?.payload as (typeof data)[number] | undefined;
                  return row ? `${row.full} – ${row.tools}` : "";
                }}
              />
              {SERIES.map((s) => (
                <Bar key={s.key} dataKey={s.key} name={STATUS_META[s.key].label} stackId="a" fill={s.color} stroke="#111722" strokeWidth={2} maxBarSize={22} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
