"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LOC } from "@/data/compare";

const S1 = "#338ced"; // series-1 (raw Terraform)
const S2 = "#e76624"; // series-2 (Terragrunt)

export function DryChart() {
  const [n, setN] = useState(2);
  const data = Array.from({ length: 12 }, (_, i) => {
    const envs = i + 1;
    return { envs, terraform: LOC.tfPerEnv * envs, terragrunt: LOC.tgFixed + LOC.tgPerEnv * envs };
  });
  const cur = data[n - 1];
  const breakEven = Math.ceil(LOC.tgFixed / (LOC.tfPerEnv - LOC.tgPerEnv));
  const [showTable, setShowTable] = useState(false);

  return (
    <div className="rounded-2xl border border-line bg-panel/70 p-5">
      <div className="mb-1 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-ink">Lines of configuration vs number of environments</h3>
          <p className="text-xs text-ink-3">
            Computed from real K_Test_2 files: raw Terraform = {LOC.tfPerEnv} lines per environment directory; Terragrunt = {LOC.tgFixed} lines once (root + module) + {LOC.tgPerEnv} per environment.
          </p>
        </div>
        <button type="button" onClick={() => setShowTable((s) => !s)} className="rounded-md border border-line px-2 py-1 text-xs text-ink-2 hover:text-ink">
          {showTable ? "Show chart" : "Show table"}
        </button>
      </div>

      <div className="my-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span className="flex items-center gap-2 text-ink-2">
          <span className="h-0.5 w-5 rounded" style={{ background: S1 }} /> Raw Terraform <b className="font-mono text-ink">{cur.terraform}</b>
        </span>
        <span className="flex items-center gap-2 text-ink-2">
          <span className="h-0.5 w-5 rounded" style={{ background: S2 }} /> Terragrunt <b className="font-mono text-ink">{cur.terragrunt}</b>
        </span>
        <span className="text-ink-3">
          at <b className="text-ink">{n}</b> environment{n > 1 ? "s" : ""} · {cur.terraform > cur.terragrunt ? `${Math.round((1 - cur.terragrunt / cur.terraform) * 100)}% less config with Terragrunt` : "raw Terraform is smaller here"}
        </span>
      </div>

      {showTable ? (
        <div className="max-h-72 overflow-auto rounded-lg border border-line">
          <table className="w-full text-sm tabular-nums">
            <thead className="sticky top-0 bg-panel-2 text-left text-xs text-ink-3">
              <tr>
                <th className="px-3 py-1.5 font-medium">Environments</th>
                <th className="px-3 py-1.5 font-medium">Raw Terraform</th>
                <th className="px-3 py-1.5 font-medium">Terragrunt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((d) => (
                <tr key={d.envs} className={d.envs === n ? "bg-elevated" : ""}>
                  <td className="px-3 py-1">{d.envs}</td>
                  <td className="px-3 py-1">{d.terraform}</td>
                  <td className="px-3 py-1">{d.terragrunt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 64, left: 0, bottom: 4 }}>
              <CartesianGrid stroke="#303030" vertical={false} />
              <XAxis dataKey="envs" tick={{ fill: "#9c9c9c", fontSize: 11 }} axisLine={{ stroke: "#474747" }} tickLine={false} label={{ value: "environments", position: "insideBottomRight", offset: -2, fill: "#9c9c9c", fontSize: 11 }} />
              <YAxis tick={{ fill: "#9c9c9c", fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
              <Tooltip contentStyle={{ background: "#161d2b", border: "1px solid #2f3a50", borderRadius: 8, fontSize: 12 }} labelFormatter={(v) => `${v} environment(s)`} itemStyle={{ color: "#e6eaf2" }} labelStyle={{ color: "#a3adbf" }} />
              <ReferenceLine x={n} stroke="#474747" strokeDasharray="3 3" />
              <Line type="linear" dataKey="terraform" name="Raw Terraform" stroke={S1} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "#111722", strokeWidth: 2 }} label={(p: { x?: number | string; y?: number | string; index?: number }) => (p.index === data.length - 1 ? <text x={Number(p.x) + 6} y={Number(p.y) + 4} fill="#a3adbf" fontSize={11}>Terraform</text> : <g />)} />
              <Line type="linear" dataKey="terragrunt" name="Terragrunt" stroke={S2} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "#111722", strokeWidth: 2 }} label={(p: { x?: number | string; y?: number | string; index?: number }) => (p.index === data.length - 1 ? <text x={Number(p.x) + 6} y={Number(p.y) + 4} fill="#a3adbf" fontSize={11}>Terragrunt</text> : <g />)} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-3 flex items-center gap-3">
        <label htmlFor="env-count" className="text-xs whitespace-nowrap text-ink-3">
          Environments: {n}
        </label>
        <input id="env-count" type="range" min={1} max={12} value={n} onChange={(e) => setN(Number(e.target.value))} className="w-full accent-[var(--color-terragrunt)]" />
      </div>
      <p className="mt-2 text-xs text-ink-3">
        Break-even at {breakEven} environments for this tiny module. Real stacks have many modules per environment, so the gap grows much faster – and every duplicated backend.tf is a chance for drift.
      </p>
    </div>
  );
}
