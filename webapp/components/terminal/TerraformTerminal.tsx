"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Database, Layers, Lock, RotateCcw, Unlock, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { highlight } from "@/lib/highlight";
import { COMPLETIONS, initialSimState, RESOURCES, runCommand, type Env, type SimState } from "@/lib/terraform-sim";
import { cn } from "@/lib/utils";
import { SourceBadge } from "@/components/ui/SourceBadge";

export const RUN_EVENT = "knight:run-terraform";

interface Line {
  id: number;
  kind: "prompt" | "out";
  text: string;
}

const QUICK = [
  { label: "init", cmd: "terraform init" },
  { label: "fmt -check", cmd: "terraform fmt -check -recursive" },
  { label: "validate", cmd: "terraform validate" },
  { label: "plan -out", cmd: "terraform plan -out=tfplan" },
  { label: "apply tfplan", cmd: "terraform apply tfplan" },
  { label: "output", cmd: "terraform output" },
  { label: "state list", cmd: "terraform state list" },
  { label: "graph", cmd: "terraform graph" },
  { label: "workspace new", cmd: "terraform workspace new feature-x" },
  { label: "destroy", cmd: "terraform destroy -auto-approve" },
];

const WELCOME = (env: Env): Line[] => [
  { id: -3, kind: "out", text: `KNIGHT Terraform simulator · working directory: terraform/${env}` },
  { id: -2, kind: "out", text: "Models the repo's real configuration (4 S3 resources, S3 backend). Nothing is executed." },
  { id: -1, kind: "out", text: "Type 'help', press Tab to autocomplete, ↑/↓ for history. Start with: terraform init" },
];

let lineId = 0;

export function TerraformTerminal() {
  const [env, setEnv] = useState<Env>("stage");
  const [sim, setSim] = useState<SimState>(() => initialSimState("stage"));
  const [lines, setLines] = useState<Line[]>(() => WELCOME("stage"));
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [tabState, setTabState] = useState<{ prefix: string; i: number } | null>(null);
  const simRef = useRef(sim);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    simRef.current = sim;
  }, [sim]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const execute = useCallback(
    (cmd: string) => {
      if (busy) return;
      const prompt = simRef.current.consoleMode ? "> " : `knight/terraform/${simRef.current.env} $ `;
      const result = runCommand(simRef.current, cmd);
      setHistory((h) => (cmd.trim() ? [...h.filter((x) => x !== cmd), cmd] : h));
      setHistIdx(null);
      setInput("");
      setSim(result.state);
      simRef.current = result.state;
      if (result.clear) {
        setLines([]);
        return;
      }
      setLines((l) => [...l, { id: lineId++, kind: "prompt", text: prompt + cmd }]);
      if (result.lines.length === 0) return;
      // stream output for a terminal feel (capped so long outputs stay snappy)
      setBusy(true);
      const delay = Math.max(8, Math.min(40, 700 / result.lines.length));
      result.lines.forEach((text, i) => {
        const t = window.setTimeout(() => {
          setLines((l) => [...l, { id: lineId++, kind: "out", text }]);
          if (i === result.lines.length - 1) setBusy(false);
        }, i * delay);
        timers.current.push(t);
      });
    },
    [busy],
  );

  // allow other components (command reference) to run commands here
  useEffect(() => {
    function onRun(e: Event) {
      const cmd = (e as CustomEvent<string>).detail;
      execute(cmd);
      inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    window.addEventListener(RUN_EVENT, onRun);
    return () => window.removeEventListener(RUN_EVENT, onRun);
  }, [execute]);

  function reset(nextEnv: Env = env) {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setBusy(false);
    setEnv(nextEnv);
    const s = initialSimState(nextEnv);
    setSim(s);
    simRef.current = s;
    setLines(WELCOME(nextEnv));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      execute(input);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      const idx = histIdx === null ? history.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(idx);
      setInput(history[idx]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx === null) return;
      const idx = histIdx + 1;
      if (idx >= history.length) {
        setHistIdx(null);
        setInput("");
      } else {
        setHistIdx(idx);
        setInput(history[idx]);
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const prefix = tabState?.prefix ?? input;
      const matches = COMPLETIONS.filter((c) => c.startsWith(prefix.trimStart()));
      if (!matches.length) return;
      const i = tabState ? (tabState.i + 1) % matches.length : 0;
      setTabState({ prefix, i });
      setInput(matches[i]);
      return;
    }
    if (e.key !== "Tab") setTabState(null);
  }

  const resources = sim.states[sim.workspace] ?? [];

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_280px]">
      <div className="overflow-hidden rounded-xl border border-line bg-[#070a10] shadow-xl shadow-black/30">
        <div className="flex flex-wrap items-center gap-3 border-b border-line bg-panel-2/80 px-4 py-2.5">
          <div className="flex gap-1.5" aria-hidden>
            <span className="size-3 rounded-full bg-[#ff5f57]" />
            <span className="size-3 rounded-full bg-[#febc2e]" />
            <span className="size-3 rounded-full bg-[#28c840]" />
          </div>
          <span className="font-mono text-xs text-ink-3">terraform/{env} — bash</span>
          <SourceBadge kind="sim" />
          <div className="ml-auto flex items-center gap-2">
            <div className="flex rounded-md border border-line bg-bg p-0.5 text-xs">
              {(["stage", "prod"] as const).map((e) => (
                <button key={e} type="button" onClick={() => reset(e)} className={cn("rounded px-2 py-0.5 font-mono", env === e ? "bg-elevated text-ink" : "text-ink-3 hover:text-ink-2")}>
                  {e}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => reset()} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs text-ink-2 hover:text-ink" aria-label="Reset simulator">
              <RotateCcw className="size-3.5" /> Reset
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="h-[420px] overflow-y-auto px-4 py-3 font-mono text-[12.5px] leading-[1.65]" onClick={() => inputRef.current?.focus()} role="log" aria-live="polite">
          {lines.map((l) =>
            l.kind === "prompt" ? (
              <div key={l.id} className="mt-2 whitespace-pre-wrap text-ink">
                <span className="text-deploy">{l.text.split(" $ ")[0]}{l.text.includes(" $ ") ? " $" : ""}</span>
                <span> {l.text.includes(" $ ") ? l.text.split(" $ ").slice(1).join(" $ ") : l.text}</span>
              </div>
            ) : (
              <div key={l.id} className="whitespace-pre-wrap text-ink-2">
                {highlight(l.text, "console")[0]}
              </div>
            ),
          )}
          <div className="mt-2 flex items-center gap-2">
            <span className="shrink-0 text-deploy">{sim.consoleMode ? ">" : `knight/terraform/${env} $`}</span>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setTabState(null);
              }}
              onKeyDown={onKeyDown}
              disabled={busy}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-label="Terraform command"
              className="min-w-0 flex-1 bg-transparent text-ink caret-plan outline-none placeholder:text-ink-3/50 focus-visible:outline-none"
              placeholder={busy ? "running…" : "terraform init"}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-line bg-panel-2/50 px-3 py-2.5">
          {QUICK.map((q) => (
            <button
              key={q.cmd}
              type="button"
              disabled={busy}
              onClick={() => execute(q.cmd)}
              className="rounded-md border border-line bg-bg/60 px-2 py-1 font-mono text-[11px] text-ink-2 transition hover:border-terraform/60 hover:text-ink disabled:opacity-40"
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* Simulated state panel */}
      <div className="space-y-3">
        <div className="rounded-xl border border-line bg-panel/80 p-4">
          <div className="mb-3 text-xs font-semibold tracking-wider text-ink-3 uppercase">Simulated state</div>
          <dl className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-2">
                <Zap className="size-3.5" /> Initialized
              </dt>
              <dd className={cn("font-mono text-xs", sim.initialized ? "text-deploy" : "text-ink-3")}>{sim.initialized ? "yes" : "no"}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-2">
                <Layers className="size-3.5" /> Workspace
              </dt>
              <dd className="font-mono text-xs text-ink">{sim.workspace}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-2">
                {sim.savedPlan ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />} Saved plan
              </dt>
              <dd className={cn("font-mono text-xs", sim.savedPlan ? "text-plan" : "text-ink-3")}>{sim.savedPlan ? "tfplan" : "—"}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-2">
                <Database className="size-3.5" /> Backend
              </dt>
              <dd className="truncate pl-2 font-mono text-[11px] text-ink-3" title={`knight-tfstate-${env}-manual`}>
                knight-tfstate-{env}-manual
              </dd>
            </div>
          </dl>
        </div>
        <div className="rounded-xl border border-line bg-panel/80 p-4">
          <div className="mb-3 flex items-center justify-between text-xs font-semibold tracking-wider text-ink-3 uppercase">
            <span>Resources in state</span>
            <span className="font-mono text-ink-2">
              {resources.length}/{RESOURCES.length}
            </span>
          </div>
          <ul className="space-y-1.5">
            {RESOURCES.map((r) => {
              const present = resources.includes(r);
              const tainted = sim.tainted.includes(r);
              return (
                <li key={r} className={cn("flex items-center gap-2 rounded-md border px-2 py-1.5 font-mono text-[10.5px] transition-colors", present ? "border-deploy/40 bg-deploy/[0.07] text-ink" : "border-dashed border-line text-ink-3")}>
                  <AnimatePresence initial={false}>
                    <motion.span key={String(present) + tainted} initial={{ scale: 0 }} animate={{ scale: 1 }} className={cn("size-1.5 shrink-0 rounded-full", tainted ? "bg-warn" : present ? "bg-deploy" : "bg-line-strong")} />
                  </AnimatePresence>
                  <span className="truncate" title={r}>
                    {r.replace("aws_s3_bucket_", "…_").replace(".app_storage", "")}
                  </span>
                  {tainted && <span className="ml-auto text-warn">tainted</span>}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-3">Try: init → plan -out → apply tfplan → output → workspace new → state list.</p>
        </div>
      </div>
    </div>
  );
}
