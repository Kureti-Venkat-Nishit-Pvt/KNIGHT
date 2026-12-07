import type { ReactNode } from "react";

/**
 * Tiny, dependency-free syntax highlighter for the languages used in KNIGHT
 * (HCL, YAML, Bash, Rego, JSON). Line-oriented regex tokenizer – good enough
 * for display, never used for parsing.
 */
export type Lang = "hcl" | "yaml" | "bash" | "rego" | "json" | "text" | "console";

type Rule = [RegExp, string];

const common: Rule[] = [
  [/^"(?:[^"\\]|\\.)*"/, "tok-str"],
  [/^'(?:[^'\\]|\\.)*'/, "tok-str"],
  [/^\b\d+(?:\.\d+)?\b/, "tok-num"],
];

const RULES: Record<Exclude<Lang, "text">, Rule[]> = {
  hcl: [
    [/^(#|\/\/).*/, "tok-com"],
    [/^\$\{[^}]*\}/, "tok-interp"],
    [/^<<-?EOF/, "tok-kw"],
    [/^\b(resource|provider|variable|output|module|terraform|backend|data|locals|include|inputs|remote_state|generate|dependency|required_providers)\b/, "tok-kw"],
    [/^\b(true|false|null)\b/, "tok-bool"],
    [/^\b[a-z_][a-z0-9_]*(?=\s*\()/, "tok-fn"],
    [/^\b[a-zA-Z_][\w-]*(?=\s*=)/, "tok-attr"],
    ...common,
  ],
  yaml: [
    [/^#.*/, "tok-com"],
    [/^\$\{\{[^}]*\}\}/, "tok-interp"],
    [/^-(?=\s)/, "tok-punc"],
    [/^[\w./-]+(?=\s*:(\s|$))/, "tok-attr"],
    [/^\b(true|false|null|push|pull_request|workflow_dispatch)\b/, "tok-bool"],
    ...common,
  ],
  bash: [
    [/^#.*/, "tok-com"],
    [/^\$\{?[A-Za-z_][A-Za-z0-9_]*\}?/, "tok-interp"],
    [/^\s--?[a-zA-Z][\w-]*/, "tok-flag"],
    [/^\b(terraform|terragrunt|checkov|tfsec|terrascan|tflint|opa|conftest|trivy|prowler|kubescape|gitleaks|codeql|pre-commit|terraform-docs|aws|az|pip|brew|choco|winget|docker|kubectl|git|curl|echo|export|cd|chmod|if|then|else|fi|function|local|set)\b/, "tok-kw"],
    ...common,
  ],
  rego: [
    [/^#.*/, "tok-com"],
    [/^\b(package|import|default|not|some|every|in|if|contains|with|as|else)\b/, "tok-kw"],
    [/^\b(deny|warn|violation|allow)\b/, "tok-fn"],
    [/^\b(input|data)\b/, "tok-attr"],
    [/^:=|^==|^!=/, "tok-punc"],
    ...common,
  ],
  json: [
    [/^"(?:[^"\\]|\\.)*"(?=\s*:)/, "tok-attr"],
    [/^\b(true|false|null)\b/, "tok-bool"],
    ...common,
  ],
  console: [
    [/^(\$|PS>|>)\s.*/, "tok-prompt"],
    [/^.*\b(Error|FAILED|FAIL|CRITICAL|HIGH)\b.*/, "tok-err"],
    [/^.*\b(Warning|WARN|MEDIUM)\b.*/, "tok-warn"],
    [/^.*\b(Success!|Passed|PASSED|PASS|Apply complete!|successfully)\b.*/, "tok-ok"],
    [/^\s*\+.*/, "tok-add"],
    [/^\s*-\s.*/, "tok-del"],
    [/^\s*~.*/, "tok-chg"],
  ],
};

function tokenizeLine(line: string, lang: Lang, key: number): ReactNode[] {
  if (lang === "text") return [line];
  const rules = RULES[lang];
  const out: ReactNode[] = [];
  let rest = line;
  let plain = "";
  let i = 0;
  const flush = () => {
    if (plain) {
      out.push(plain);
      plain = "";
    }
  };
  while (rest.length > 0) {
    let matched = false;
    for (const [re, cls] of rules) {
      const m = re.exec(rest);
      if (m && m[0].length > 0) {
        flush();
        out.push(
          <span key={`${key}-${i++}`} className={cls}>
            {m[0]}
          </span>,
        );
        rest = rest.slice(m[0].length);
        matched = true;
        break;
      }
    }
    if (!matched) {
      // consume a full word or single char to keep word-boundary rules sane
      const w = /^[A-Za-z0-9_]+|^./.exec(rest)![0];
      plain += w;
      rest = rest.slice(w.length);
    }
  }
  flush();
  return out;
}

export function highlight(code: string, lang: Lang): ReactNode[][] {
  return code.replace(/\n$/, "").split("\n").map((line, idx) => tokenizeLine(line, lang, idx));
}
