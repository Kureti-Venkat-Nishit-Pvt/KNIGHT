"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { CommandLine, DemoFrame, Label, Segmented, SevBadge, Toggle, type Sev } from "./shared";

type Target = "image" | "config" | "fs" | "sbom";

interface Vuln {
  id: string;
  pkg: string;
  sev: Sev;
  installed: string;
  fixed: string | null;
  title: string;
}

// Real CVE identifiers; image name and installed versions are illustrative.
const IMAGE_VULNS: Vuln[] = [
  { id: "CVE-2024-3094", pkg: "xz-utils", sev: "CRITICAL", installed: "5.6.0-0.2", fixed: "5.6.1+really5.4.5-1", title: "Malicious code in xz/liblzma (backdoor)" },
  { id: "CVE-2023-45853", pkg: "zlib1g", sev: "CRITICAL", installed: "1:1.2.13.dfsg-1", fixed: null, title: "Integer overflow in MiniZip (will not fix)" },
  { id: "CVE-2023-38545", pkg: "curl", sev: "HIGH", installed: "7.88.1-10", fixed: "7.88.1-10+deb12u4", title: "SOCKS5 heap buffer overflow" },
  { id: "CVE-2023-4911", pkg: "libc6", sev: "HIGH", installed: "2.36-9", fixed: "2.36-9+deb12u3", title: "Buffer overflow in ld.so (Looney Tunables)" },
  { id: "CVE-2023-44487", pkg: "golang.org/x/net", sev: "HIGH", installed: "v0.10.0", fixed: "0.17.0", title: "HTTP/2 rapid reset can cause excessive work" },
  { id: "CVE-2022-40897", pkg: "setuptools", sev: "MEDIUM", installed: "65.5.0", fixed: "65.5.1", title: "ReDoS in package_index.py" },
  { id: "CVE-2011-3374", pkg: "apt", sev: "LOW", installed: "2.6.1", fixed: null, title: "Weak key validation (no fix available)" },
];

const CONFIG_FINDINGS = [
  { id: "AVD-AWS-0089", sev: "LOW" as Sev, title: "Bucket has logging disabled", lines: "main.tf:17-26", ignoreRule: "aws-s3-enable-bucket-logging" },
  { id: "AVD-AWS-0132", sev: "HIGH" as Sev, title: "Bucket does not encrypt data with a customer managed key", lines: "main.tf:37-45", ignoreRule: "aws-s3-encryption-customer-key" },
];

const SEVS: Sev[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

export function TrivyDemo() {
  const [target, setTarget] = useState<Target>("image");
  const [sevs, setSevs] = useState<Sev[]>(["CRITICAL", "HIGH"]);
  const [ignoreUnfixed, setIgnoreUnfixed] = useState(false);
  const [honorIgnores, setHonorIgnores] = useState(true);

  const vulns = useMemo(() => IMAGE_VULNS.filter((v) => sevs.includes(v.sev) && (!ignoreUnfixed || v.fixed)), [sevs, ignoreUnfixed]);
  const config = CONFIG_FINDINGS.filter((c) => sevs.includes(c.sev) && !honorIgnores);
  const count = (s: Sev) => vulns.filter((v) => v.sev === s).length;

  const cmd = (() => {
    const sev = sevs.length && sevs.length < 4 ? ` --severity ${SEVS.filter((s) => sevs.includes(s)).join(",")}` : "";
    switch (target) {
      case "image":
        return `trivy image${sev}${ignoreUnfixed ? " --ignore-unfixed" : ""} --exit-code 1 knight-tools:1.0`;
      case "config":
        return `trivy config${sev} terraform/stage`;
      case "fs":
        return `trivy fs --scanners vuln,secret,misconfig${sev} .`;
      case "sbom":
        return "trivy image --format cyclonedx -o sbom.json knight-tools:1.0";
    }
  })();

  const failing = target === "image" ? vulns.length > 0 : target === "config" || target === "fs" ? config.length > 0 : false;

  return (
    <DemoFrame title="Multi-target scanner" description="One binary, four jobs. Switch target type, filter severities, drop unfixable CVEs, and see how Trivy treats KNIGHT's inline tfsec:ignore annotations. The container image is illustrative (K_Test_2 builds no images); CVE IDs are real.">
      <div className="mb-4 flex flex-wrap items-end gap-4">
        <div>
          <Label>Target</Label>
          <Segmented value={target} onChange={setTarget} options={[{ value: "image", label: "image" }, { value: "config", label: "config (Terraform)" }, { value: "fs", label: "fs" }, { value: "sbom", label: "SBOM" }]} />
        </div>
        {target !== "sbom" && (
          <div>
            <Label>--severity</Label>
            <div className="flex gap-1">
              {SEVS.map((s) => (
                <button key={s} type="button" onClick={() => setSevs((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]))} className={cn("rounded-md border px-2 py-1 font-mono text-[10.5px] transition", sevs.includes(s) ? "border-line-strong bg-elevated text-ink" : "border-line text-ink-3 opacity-60")}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[260px_minmax(0,1fr)]">
        <div className="space-y-2">
          {target === "image" && <Toggle checked={ignoreUnfixed} onChange={setIgnoreUnfixed} label={<span className="font-mono text-[12px]">--ignore-unfixed</span>} hint="Hide vulnerabilities with no fixed version" />}
          {(target === "config" || target === "fs") && <Toggle checked={honorIgnores} onChange={setHonorIgnores} label="Honour inline ignores" hint="Trivy respects tfsec:ignore / trivy:ignore comments in KNIGHT's main.tf" tone="deploy" />}
          {target === "image" && (
            <div className="grid grid-cols-2 gap-2">
              {SEVS.map((s) => (
                <div key={s} className="rounded-lg border border-line bg-bg/40 p-2 text-center">
                  <div className="text-xl font-semibold text-ink">{count(s)}</div>
                  <SevBadge sev={s} />
                </div>
              ))}
            </div>
          )}
          <div className={cn("rounded-lg border px-3 py-2 text-sm font-medium", target === "sbom" ? "border-line text-ink-2" : failing ? "border-critical/40 bg-critical/[0.06] text-[#ff8a8a]" : "border-good/40 bg-good/[0.06] text-[#53c556]")}>
            {target === "sbom" ? "SBOM generated – no gate" : failing ? "✗ exit code 1 – image not pushed" : "✓ exit code 0 – gate passed"}
          </div>
        </div>

        <div className="min-w-0 space-y-3">
          <CommandLine command={cmd} />
          {target === "image" && (
            <div className="overflow-x-auto rounded-lg border border-line">
              <div className="border-b border-line bg-panel-2 px-3 py-2 font-mono text-[12px] text-ink-2">
                knight-tools:1.0 (debian 12.4) – Total: {vulns.length} ({SEVS.filter((s) => sevs.includes(s)).map((s) => `${s}: ${count(s)}`).join(", ")})
              </div>
              <table className="w-full min-w-[640px] text-[12px]">
                <thead className="text-left text-[11px] text-ink-3">
                  <tr className="border-b border-line">
                    {["Library", "Vulnerability", "Severity", "Installed", "Fixed", "Title"].map((h) => (
                      <th key={h} className="px-3 py-1.5 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono">
                  {vulns.map((v) => (
                    <tr key={v.id} className="bg-bg/30">
                      <td className="px-3 py-1.5 text-ink">{v.pkg}</td>
                      <td className="px-3 py-1.5 text-plan">{v.id}</td>
                      <td className="px-3 py-1.5">
                        <SevBadge sev={v.sev} />
                      </td>
                      <td className="px-3 py-1.5 text-ink-2">{v.installed}</td>
                      <td className={cn("px-3 py-1.5", v.fixed ? "text-[#6ee7a8]" : "text-ink-3")}>{v.fixed ?? "—"}</td>
                      <td className="px-3 py-1.5 font-sans text-ink-2">{v.title}</td>
                    </tr>
                  ))}
                  {vulns.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center font-sans text-ink-3">
                        No vulnerabilities at the selected severities.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          {(target === "config" || target === "fs") && (
            <CodeBlock
              lang="console"
              title="stdout"
              code={[
                ...(target === "fs" ? ["scripts/ (python) – no lock file, 0 vulnerabilities", "Secrets: 0 detected", ""] : []),
                "main.tf (terraform)",
                "",
                `Tests: 9 (SUCCESSES: 7, FAILURES: ${config.length})${honorIgnores ? "  – 2 ignored by inline annotations" : ""}`,
                `Failures: ${config.length} (HIGH: ${config.filter((c) => c.sev === "HIGH").length}, LOW: ${config.filter((c) => c.sev === "LOW").length})`,
                ...config.flatMap((c) => ["", `${c.id} (${c.sev}): ${c.title}`, "════════════════════════════════════════", ` ${c.lines}   (tfsec rule: ${c.ignoreRule})`]),
              ].join("\n")}
            />
          )}
          {target === "sbom" && (
            <CodeBlock
              lang="json"
              title="sbom.json (CycloneDX, excerpt)"
              code={JSON.stringify(
                {
                  bomFormat: "CycloneDX",
                  specVersion: "1.6",
                  metadata: { component: { type: "container", name: "knight-tools", version: "1.0" } },
                  components: IMAGE_VULNS.slice(0, 4).map((v) => ({ type: "library", name: v.pkg, version: v.installed, purl: `pkg:deb/debian/${v.pkg}@${v.installed}` })),
                },
                null,
                2,
              )}
            />
          )}
        </div>
      </div>
    </DemoFrame>
  );
}
