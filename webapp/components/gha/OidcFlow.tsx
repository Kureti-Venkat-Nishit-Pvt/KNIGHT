"use client";

import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const STEPS = [
  { from: "GitHub Actions job", to: "GitHub OIDC provider", msg: "permissions: id-token: write → request a signed JWT" },
  { from: "GitHub OIDC provider", to: "GitHub Actions job", msg: "JWT with claims: repo, ref=refs/heads/K_Test_2, environment" },
  { from: "GitHub Actions job", to: "AWS STS / Entra ID", msg: "AssumeRoleWithWebIdentity (or federated credential exchange)" },
  { from: "AWS STS / Entra ID", to: "GitHub Actions job", msg: "Trust policy checks claims → short-lived credentials (≈1h)" },
  { from: "GitHub Actions job", to: "Terraform → AWS / Azure", msg: "terraform plan / apply with temporary credentials – nothing stored" },
];

const ACTORS = ["GitHub Actions job", "GitHub OIDC provider", "AWS STS / Entra ID", "Terraform → AWS / Azure"];

export function OidcFlow() {
  const [step, setStep] = useState(-1);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function play() {
    timers.current.forEach(clearTimeout);
    timers.current = STEPS.map((_, i) => window.setTimeout(() => setStep(i), i * 900));
    setStep(-1);
  }

  return (
    <div className="rounded-2xl border border-line bg-panel/70 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink">OIDC authentication – replacing stored AWS keys</h3>
          <p className="text-xs text-ink-3">KNIGHT currently uses AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY secrets; OIDC is on its README roadmap.</p>
        </div>
        <button type="button" onClick={play} className="inline-flex items-center gap-1.5 rounded-lg bg-azure px-3 py-1.5 text-sm font-semibold text-bg hover:brightness-110">
          <Play className="size-4" /> Play handshake
        </button>
      </div>
      <div className="grid grid-cols-4 gap-2 text-center">
        {ACTORS.map((a) => {
          const active = step >= 0 && (STEPS[step].from === a || STEPS[step].to === a);
          return (
            <div key={a} className={cn("rounded-lg border px-2 py-2 text-[11.5px] font-medium transition-colors sm:text-[12.5px]", active ? "border-azure/70 bg-azure/10 text-ink" : "border-line bg-bg/40 text-ink-2")}>
              {a}
            </div>
          );
        })}
      </div>
      <ol className="mt-3 space-y-1.5">
        {STEPS.map((s, i) => {
          const fi = ACTORS.indexOf(s.from);
          const ti = ACTORS.indexOf(s.to);
          const left = Math.min(fi, ti);
          const span = Math.abs(ti - fi) + 1;
          return (
            <motion.li key={i} animate={{ opacity: step >= i ? 1 : 0.3 }} className="grid grid-cols-4 gap-2">
              <div className="relative rounded-md border border-line bg-bg/40 px-2 py-1.5 text-[11.5px] text-ink-2" style={{ gridColumn: `${left + 1} / span ${span}` }}>
                <span className="mr-1 font-mono text-azure">{i + 1}.</span>
                {ti > fi ? "→" : "←"} {s.msg}
              </div>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
