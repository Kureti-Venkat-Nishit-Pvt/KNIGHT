import type { RepoStatus } from "./repo";

export type ToolCategory =
  | "Code & Secret Security"
  | "Infrastructure Security"
  | "Policy Enforcement"
  | "Container Security"
  | "Cloud Security"
  | "Kubernetes Security"
  | "Documentation & Code Quality"
  | "Infrastructure Management";

export const TOOL_CATEGORIES: ToolCategory[] = [
  "Code & Secret Security",
  "Infrastructure Security",
  "Policy Enforcement",
  "Container Security",
  "Cloud Security",
  "Kubernetes Security",
  "Documentation & Code Quality",
  "Infrastructure Management",
];

export type Stage = "design" | "plan" | "security" | "deploy";

export interface Cmd {
  purpose: string;
  command: string;
}

export interface Tool {
  slug: string;
  name: string;
  category: ToolCategory;
  stage: Stage;
  tagline: string;
  status: RepoStatus;
  statusDetail: string;
  docsPath?: string;
  website: string;
  what: string;
  why: string;
  install: { platform: string; command: string }[];
  commands: Cmd[];
  example: { command: string; output: string };
  advantages: string[];
  limitations: string[];
  whenInWorkflow: string;
  gha: string;
  ghaSource: "repo" | "demo";
  keywords: string[];
}

export const TOOLS: Tool[] = [
  // ───────────────────────────── Code & Secret Security
  {
    slug: "gitleaks",
    name: "Gitleaks",
    category: "Code & Secret Security",
    stage: "security",
    tagline: "Detect hardcoded secrets in git history and staged changes",
    status: "reference",
    statusDetail: "Listed under '01 — Source Code Security' in the Tools Workflow diagram (docs/01). Not configured in K_Test_2.",
    docsPath: "docs/01-KNIGHT_TF_Fundamentals_Guide.md",
    website: "https://github.com/gitleaks/gitleaks",
    what: "Gitleaks scans git commits, directories and staged changes for secrets – API keys, cloud credentials, tokens and private keys – using regex rules plus entropy checks.",
    why: "Terraform repos attract credentials: provider blocks, tfvars and CI files. A leaked AWS key in history stays exploitable even after it is deleted from the latest commit. Gitleaks catches it before push and in CI.",
    install: [
      { platform: "macOS / Linux (Homebrew)", command: "brew install gitleaks" },
      { platform: "Docker", command: "docker pull zricethezav/gitleaks:latest" },
      { platform: "Go", command: "go install github.com/zricethezav/gitleaks/v8@latest" },
    ],
    commands: [
      { purpose: "Scan full git history", command: "gitleaks detect --source . -v" },
      { purpose: "Scan staged changes (pre-commit)", command: "gitleaks protect --staged -v" },
      { purpose: "Scan a directory (no git)", command: "gitleaks detect --no-git --source terraform/" },
      { purpose: "SARIF report for GitHub code scanning", command: "gitleaks detect --report-format sarif --report-path gitleaks.sarif" },
      { purpose: "Redact secrets in output", command: "gitleaks detect --redact" },
      { purpose: "Ignore known findings (baseline)", command: "gitleaks detect --baseline-path gitleaks-baseline.json" },
      { purpose: "Custom rules", command: "gitleaks detect --config .gitleaks.toml" },
    ],
    example: {
      command: "gitleaks detect --source . --redact -v",
      output: `Finding:     access_key = "REDACTED"
Secret:      REDACTED
RuleID:      aws-access-token
Entropy:     3.684
File:        terraform/stage/provider.tf
Line:        3
Commit:      4f2c9e1
Author:      developer
Date:        2026-01-14T10:12:44Z
Fingerprint: 4f2c9e1:terraform/stage/provider.tf:aws-access-token:3

INF 12 commits scanned.
INF scan completed in 184ms
WRN leaks found: 1`,
    },
    advantages: ["Scans entire git history, not just the working tree", "Fast single binary; ideal as a pre-commit hook", "SARIF output integrates with GitHub code scanning", "Extensible TOML rules and allowlists"],
    limitations: ["Regex/entropy based – false positives on test fixtures", "Cannot tell if a secret is still valid", "Rewriting history is still required after a real leak", "The official GitHub Action requires a license for organization accounts"],
    whenInWorkflow: "First gate: locally via pre-commit (protect --staged) and as the first CI job on every push and pull request.",
    gha: `- name: Gitleaks secret scan
  uses: gitleaks/gitleaks-action@v2
  env:
    GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}
    # Organization accounts need a free license key:
    # GITLEAKS_LICENSE: \${{ secrets.GITLEAKS_LICENSE }}`,
    ghaSource: "demo",
    keywords: ["secrets", "credentials", "leak", "sarif"],
  },
  {
    slug: "codeql",
    name: "CodeQL",
    category: "Code & Secret Security",
    stage: "security",
    tagline: "Semantic static analysis (SAST) by GitHub",
    status: "reference",
    statusDetail: "Listed as SAST under '01 — Source Code Security' in the Tools Workflow diagram (docs/01). Not configured in K_Test_2.",
    docsPath: "docs/01-KNIGHT_TF_Fundamentals_Guide.md",
    website: "https://codeql.github.com/",
    what: "CodeQL builds a queryable database from source code and runs security queries that trace data flow from untrusted sources to dangerous sinks (injection, path traversal, insecure deserialization…).",
    why: "IaC repos still contain code: helper scripts, Lambda functions, the bootstrap shell script and GitHub Actions workflows themselves. CodeQL finds vulnerabilities in that code and in workflow definitions (e.g. untrusted input in run: steps).",
    install: [
      { platform: "GitHub CLI extension", command: "gh extension install github/gh-codeql" },
      { platform: "CodeQL CLI bundle", command: "Download codeql-bundle-<platform>.tar.gz from github.com/github/codeql-action/releases" },
    ],
    commands: [
      { purpose: "List supported languages", command: "codeql resolve languages" },
      { purpose: "Create a database (Python)", command: "codeql database create codeql-db --language=python --source-root ." },
      { purpose: "Create a database (Actions workflows)", command: "codeql database create codeql-db --language=actions" },
      { purpose: "Analyze with default suite → SARIF", command: "codeql database analyze codeql-db codeql/python-queries --format=sarif-latest --output=results.sarif" },
      { purpose: "Security-extended suite", command: "codeql database analyze codeql-db codeql/python-queries:codeql-suites/python-security-extended.qls --format=csv --output=results.csv" },
    ],
    example: {
      command: "codeql database analyze codeql-db --format=sarif-latest --output=results.sarif",
      output: `Running queries.
[1/42] Evaluating py/command-line-injection ... done
[2/42] Evaluating py/path-injection ... done
...
Interpreting results.
Shutting down query evaluator.
Analysis produced the following results:
  py/command-line-injection  error    scripts/deploy_helper.py:27
    This command line depends on a user-provided value.
1 result(s) written to results.sarif`,
    },
    advantages: ["Deep inter-procedural data-flow analysis", "Free for public repositories via GitHub code scanning", "Findings appear inline on pull requests", "Large maintained query packs"],
    limitations: ["Does not analyze HCL / Terraform – use Checkov, tfsec or Trivy for IaC", "Slower than linters; compiled languages need a build", "Private repos require GitHub Advanced Security"],
    whenInWorkflow: "Runs in parallel with Gitleaks on pull requests and on a schedule; not a pre-commit tool.",
    gha: `permissions:
  security-events: write
  contents: read
steps:
  - uses: actions/checkout@v4
  - uses: github/codeql-action/init@v3
    with:
      languages: actions, python
  - uses: github/codeql-action/analyze@v3`,
    ghaSource: "demo",
    keywords: ["sast", "static analysis", "data flow", "github"],
  },

  // ───────────────────────────── Infrastructure Security
  {
    slug: "checkov",
    name: "Checkov",
    category: "Infrastructure Security",
    stage: "security",
    tagline: "Policy-as-code IaC security & compliance scanner",
    status: "documented",
    statusDetail: "Documented in docs/01 (commands & sample output) and docs/Installation_Guide/03. The README lists it as a commit hook, but it is not in .pre-commit-config.yaml.",
    docsPath: "docs/Installation_Guide/03-Checkov_Installation_Guide.md",
    website: "https://www.checkov.io/",
    what: "Checkov scans Terraform, Terraform plan JSON, CloudFormation, Kubernetes, Dockerfiles and GitHub Actions for misconfigurations using 1,000+ built-in policies (CKV_* IDs) mapped to CIS and other benchmarks.",
    why: "Catches insecure defaults – unencrypted buckets, missing logging, public access – before terraform apply, and maps them to compliance frameworks auditors recognize.",
    install: [
      { platform: "pip (documented in KNIGHT)", command: "pip install checkov" },
      { platform: "Upgrade (documented in KNIGHT)", command: "pip install --upgrade checkov" },
      { platform: "Homebrew", command: "brew install checkov" },
      { platform: "Docker", command: "docker run --rm -v $(pwd):/tf bridgecrew/checkov -d /tf" },
    ],
    commands: [
      { purpose: "Scan current directory", command: "checkov -d ." },
      { purpose: "Scan a specific Terraform file", command: "checkov -f main.tf" },
      { purpose: "Output as JSON", command: "checkov -d . -o json" },
      { purpose: "Output as CLI", command: "checkov -d . -o cli" },
      { purpose: "Skip specific checks", command: "checkov -d . --skip-check CKV_AWS_18" },
      { purpose: "Only Terraform framework, compact", command: "checkov -d terraform/ --framework terraform --compact" },
      { purpose: "Scan a plan file", command: "checkov -f tfplan.json --repo-root-for-plan-enrichment ." },
      { purpose: "Never fail the build (report only)", command: "checkov -d . --soft-fail" },
    ],
    example: {
      command: "checkov -d terraform/stage --framework terraform --compact",
      output: `terraform scan results:

Passed checks: 7, Failed checks: 5, Skipped checks: 0

Check: CKV_AWS_18: "Ensure the S3 bucket has access logging enabled"
	FAILED for resource: aws_s3_bucket.app_storage
Check: CKV_AWS_145: "Ensure that S3 buckets are encrypted with KMS by default"
	FAILED for resource: aws_s3_bucket.app_storage
Check: CKV_AWS_144: "Ensure that S3 bucket has cross-region replication enabled"
	FAILED for resource: aws_s3_bucket.app_storage
Check: CKV2_AWS_61: "Ensure that an S3 bucket has a lifecycle configuration"
	FAILED for resource: aws_s3_bucket.app_storage
Check: CKV2_AWS_62: "Ensure S3 buckets should have event notifications enabled"
	FAILED for resource: aws_s3_bucket.app_storage`,
    },
    advantages: ["Very broad coverage (Terraform, plans, K8s, Docker, GitHub Actions)", "Graph-based checks across connected resources (CKV2_*)", "Compliance mapping (CIS, SOC2, PCI…)", "Inline suppressions with mandatory reasons"],
    limitations: ["Strict defaults produce many findings on demo code (e.g. replication, event notifications)", "Python dependency; slower than single-binary tools", "Some checks need plan enrichment to resolve variables"],
    whenInWorkflow: "After validate/TFLint and before plan approval – locally (pre-commit) and as a CI security gate with SARIF upload.",
    gha: `- name: Checkov
  uses: bridgecrewio/checkov-action@v12
  with:
    directory: terraform/
    framework: terraform
    output_format: cli,sarif
    output_file_path: console,checkov.sarif
    soft_fail: false`,
    ghaSource: "demo",
    keywords: ["ckv", "compliance", "cis", "misconfiguration", "policy"],
  },
  {
    slug: "tfsec",
    name: "tfsec",
    category: "Infrastructure Security",
    stage: "security",
    tagline: "Fast Terraform-focused static security scanner",
    status: "implemented",
    statusDetail: "Configured as the 'tfsec' pre-commit hook. The repo's Terraform contains inline tfsec:ignore annotations for bucket logging and customer-managed keys.",
    docsPath: "docs/Installation_Guide/05-tfsec_Installation_Guide.md",
    website: "https://github.com/aquasecurity/tfsec",
    what: "tfsec statically analyzes Terraform (including modules and variables) against built-in rules such as aws-s3-enable-bucket-encryption, with severity levels and inline ignore comments.",
    why: "Gives developers sub-second security feedback on every commit. KNIGHT uses it as its local security gate and documents accepted risks with tfsec:ignore comments.",
    install: [
      { platform: "Homebrew", command: "brew install tfsec" },
      { platform: "Chocolatey (Windows)", command: "choco install tfsec" },
      { platform: "Go", command: "go install github.com/aquasecurity/tfsec/cmd/tfsec@latest" },
    ],
    commands: [
      { purpose: "Scan current directory", command: "tfsec ." },
      { purpose: "Scan specific folder", command: "tfsec terraform/" },
      { purpose: "Output JSON", command: "tfsec . --format json" },
      { purpose: "Output SARIF", command: "tfsec . --format sarif" },
      { purpose: "Exclude a rule", command: "tfsec . --exclude aws-s3-enable-bucket-logging" },
      { purpose: "Fail only on HIGH+", command: "tfsec . --minimum-severity HIGH" },
      { purpose: "Show ignored findings too", command: "tfsec . --include-ignored" },
    ],
    example: {
      command: "tfsec terraform/stage",
      output: `  timings
  ──────────────────────────────────────────
  disk i/o             1.2ms
  parsing              4.8ms
  adaptation           0.9ms
  checks               6.1ms
  total                13.0ms

  counts
  ──────────────────────────────────────────
  modules downloaded   0
  modules processed    1
  blocks processed     9
  files read           4

  results
  ──────────────────────────────────────────
  passed               7
  ignored              2
  critical             0
  high                 0
  medium               0
  low                  0

No problems detected!`,
    },
    advantages: ["Very fast single binary – perfect for pre-commit", "Understands modules, variables and functions", "Inline, reviewable ignores (tfsec:ignore:<rule> <reason>)", "SARIF/JSON/JUnit outputs"],
    limitations: ["Terraform only", "Now maintained as part of Trivy – new rules land in 'trivy config'", "No cross-resource compliance mapping like Checkov"],
    whenInWorkflow: "On every commit via pre-commit (as KNIGHT does) and repeated in CI so --no-verify can't bypass it.",
    gha: `- name: tfsec
  uses: aquasecurity/tfsec-action@v1.0.3
  with:
    working_directory: terraform/
    soft_fail: false`,
    ghaSource: "demo",
    keywords: ["security", "aws", "ignore", "severity"],
  },
  {
    slug: "terrascan",
    name: "Terrascan",
    category: "Infrastructure Security",
    stage: "security",
    tagline: "OPA/Rego-based IaC compliance scanner",
    status: "documented",
    statusDetail: "Documented in docs/01 and docs/Installation_Guide/04. Listed in the README hooks but not in .pre-commit-config.yaml.",
    docsPath: "docs/Installation_Guide/04-Terrascan_Installation_Guide.md",
    website: "https://github.com/tenable/terrascan",
    what: "Terrascan detects security and compliance violations in Terraform, Kubernetes, Helm, Kustomize and Dockerfiles. Its 500+ policies are written in Rego, so custom policies use the same language as OPA.",
    why: "Adds a second, policy-engine-based opinion. Because its policies are Rego, teams can extend it with organization rules without learning a new DSL.",
    install: [
      { platform: "Homebrew", command: "brew install terrascan" },
      { platform: "Docker", command: "docker run --rm -v $(pwd):/iac -w /iac tenable/terrascan scan" },
      { platform: "Windows (documented in KNIGHT)", command: "Download terrascan_<version>_Windows_x86_64.zip and add it to PATH" },
    ],
    commands: [
      { purpose: "Scan current directory", command: "terrascan scan" },
      { purpose: "Scan Terraform directory", command: "terrascan scan -d ." },
      { purpose: "Scan specific file", command: "terrascan scan -f main.tf" },
      { purpose: "Output JSON", command: "terrascan scan -o json" },
      { purpose: "Specify IaC type", command: "terrascan scan -t terraform" },
      { purpose: "IaC type + cloud policy type", command: "terrascan scan -i terraform -t aws" },
      { purpose: "SARIF for code scanning", command: "terrascan scan -i terraform -o sarif > terrascan.sarif" },
      { purpose: "Skip a rule", command: "terrascan scan --skip-rules=AC_AWS_0214" },
    ],
    example: {
      command: "terrascan scan -i terraform -t aws -d terraform/stage",
      output: `Violation Details -

	Description    :	Ensure that S3 bucket has access logging enabled
	File           :	main.tf
	Line           :	17
	Severity       :	MEDIUM

	Description    :	Ensure S3 buckets use a customer managed KMS key
	File           :	main.tf
	Line           :	37
	Severity       :	HIGH

Scan Summary -

	File/Folder         :	terraform/stage
	IaC Type            :	terraform
	Scanned At          :	2026-12-06 10:14:22
	Policies Validated  :	146
	Violated Policies   :	2
	Low                 :	0
	Medium              :	1
	High                :	1`,
    },
    advantages: ["Rego policies – consistent with OPA/Conftest", "Multi-IaC (Terraform, K8s, Helm, Docker)", "Multiple output formats incl. SARIF and JUnit", "Can run as a Kubernetes admission controller"],
    limitations: ["Slower release cadence than Checkov/Trivy", "Overlapping findings with Checkov and tfsec need triage", "Policy download on first run (terrascan init)"],
    whenInWorkflow: "Alongside Checkov and tfsec in the IaC security stage; often chosen when Rego-based custom policy is required.",
    gha: `- name: Terrascan
  uses: tenable/terrascan-action@main
  with:
    iac_type: terraform
    policy_type: aws
    iac_dir: terraform/
    sarif_upload: true
    only_warn: false`,
    ghaSource: "demo",
    keywords: ["compliance", "rego", "tenable", "policy"],
  },
  {
    slug: "tflint",
    name: "TFLint",
    category: "Infrastructure Security",
    stage: "design",
    tagline: "Pluggable Terraform linter",
    status: "implemented",
    statusDetail: "Configured as the 'tflint' pre-commit hook (antonbabenko/pre-commit-terraform v1.80.0).",
    docsPath: "docs/Installation_Guide/06-TFLint_Installation_Guide.md",
    website: "https://github.com/terraform-linters/tflint",
    what: "TFLint finds errors terraform validate can't – invalid instance types, deprecated syntax, unused declarations, naming violations – through a core ruleset plus provider plugins (AWS, Azure, Google).",
    why: "validate only checks syntax and types. TFLint's AWS plugin knows real provider values (e.g. that t2.superxl isn't an instance type) and enforces team conventions before code review.",
    install: [
      { platform: "Homebrew", command: "brew install tflint" },
      { platform: "Chocolatey (Windows)", command: "choco install tflint" },
      { platform: "Linux script", command: "curl -s https://raw.githubusercontent.com/terraform-linters/tflint/master/install_linux.sh | bash" },
    ],
    commands: [
      { purpose: "Scan current directory", command: "tflint" },
      { purpose: "Initialize plugins", command: "tflint --init" },
      { purpose: "Scan module recursively", command: "tflint --recursive" },
      { purpose: "Specify configuration file", command: "tflint --config=.tflint.hcl" },
      { purpose: "Output JSON", command: "tflint --format json" },
      { purpose: "Fail only on errors", command: "tflint --minimum-failure-severity=error" },
      { purpose: "Auto-fix supported issues", command: "tflint --fix" },
    ],
    example: {
      command: "tflint --recursive",
      output: `2 issue(s) found:

Warning: variable "aws_region" is declared but not used (terraform_unused_declarations)

  on variables.tf line 1:
   1: variable "aws_region" {

Error: "t2.superxl" is an invalid value as instance_type (aws_instance_invalid_type)

  on compute.tf line 4:
   4:   instance_type = "t2.superxl"`,
    },
    advantages: ["Catches provider-specific mistakes before plan", "Pluggable rulesets (AWS, Azure, GCP, custom)", "Fast and pre-commit friendly", "Can auto-fix some issues"],
    limitations: ["Not a security scanner", "Plugins must be initialized (tflint --init)", "Deep checks of module calls require configuration"],
    whenInWorkflow: "Design stage: right after fmt/validate, before security scanning. KNIGHT runs it on every commit.",
    gha: `- uses: terraform-linters/setup-tflint@v4
  with:
    tflint_version: latest
- name: TFLint
  run: |
    tflint --init
    tflint --recursive --format compact`,
    ghaSource: "demo",
    keywords: ["lint", "rules", "plugin", "quality"],
  },

  // ───────────────────────────── Policy Enforcement
  {
    slug: "opa",
    name: "Open Policy Agent",
    category: "Policy Enforcement",
    stage: "plan",
    tagline: "General-purpose policy engine (Rego)",
    status: "documented",
    statusDetail: "Documented in docs/01 (Rego example, commands) and docs/Installation_Guide/01. Not wired into CI.",
    docsPath: "docs/Installation_Guide/01-OPA_Installation_Guide.md",
    website: "https://www.openpolicyagent.org/",
    what: "OPA evaluates policies written in Rego against any JSON input – Terraform plans, Kubernetes objects, API requests – and returns decisions such as allow/deny with messages.",
    why: "Security scanners encode generic best practice. OPA encodes *your* rules: mandatory tags, allowed regions, approved instance sizes, naming standards – evaluated against the actual plan.",
    install: [
      { platform: "Homebrew", command: "brew install opa" },
      { platform: "Linux binary", command: "curl -L -o opa https://openpolicyagent.org/downloads/latest/opa_linux_amd64_static && chmod +x opa" },
      { platform: "Windows (documented in KNIGHT)", command: "Download opa_windows_amd64.exe, rename to opa.exe, add to PATH" },
    ],
    commands: [
      { purpose: "Evaluate policy using OPA", command: 'opa eval --data policy.rego --input input.json "data.main.deny"' },
      { purpose: "Check OPA version", command: "opa version" },
      { purpose: "Format Rego policy", command: "opa fmt policy.rego" },
      { purpose: "Pretty output", command: 'opa eval -d policy/ -i tfplan.json --format pretty "data.terraform.deny"' },
      { purpose: "Unit-test policies", command: "opa test policy/ -v" },
      { purpose: "Static check of policies", command: "opa check policy/" },
    ],
    example: {
      command: 'opa eval -d policy/ -i tfplan.json --format pretty "data.terraform.deny"',
      output: `[
  "aws_s3_bucket.app_storage: missing required tag 'Owner'"
]`,
    },
    advantages: ["One policy language for Terraform, Kubernetes, APIs and CI", "Policies are unit-testable (opa test)", "CNCF graduated project", "Decouples policy from tooling"],
    limitations: ["Rego has a learning curve", "Needs plan JSON (terraform show -json) for accurate Terraform checks", "No built-in rule library – you write the policies"],
    whenInWorkflow: "Plan & Validate stage: evaluate the JSON plan after terraform plan and before apply approval (usually via Conftest).",
    gha: `- uses: open-policy-agent/setup-opa@v2
  with:
    version: latest
- name: Policy check
  run: |
    terraform show -json tfplan > tfplan.json
    opa eval -d policy/ -i tfplan.json --fail-defined "data.terraform.deny[x]"`,
    ghaSource: "demo",
    keywords: ["rego", "policy as code", "governance", "plan json"],
  },
  {
    slug: "conftest",
    name: "Conftest",
    category: "Policy Enforcement",
    stage: "plan",
    tagline: "Test configuration files with OPA policies",
    status: "documented",
    statusDetail: "Documented in docs/01 and docs/Installation_Guide/02 (Rego examples, sample pass/fail output). Not wired into CI.",
    docsPath: "docs/Installation_Guide/02-Conftest_Intallation_Guide.md",
    website: "https://www.conftest.dev/",
    what: "Conftest is a CLI built on OPA that runs Rego deny/warn rules against structured files – HCL, Terraform plan JSON, YAML, Dockerfiles – and reports results like a test runner.",
    why: "Makes OPA practical in pipelines: native parsers for many formats, CI-friendly output (TAP, JUnit, GitHub annotations) and policy sharing via OCI registries.",
    install: [
      { platform: "Homebrew", command: "brew install conftest" },
      { platform: "Scoop (Windows)", command: "scoop install conftest" },
      { platform: "Docker", command: "docker run --rm -v $(pwd):/project openpolicyagent/conftest test main.tf" },
    ],
    commands: [
      { purpose: "Test a Terraform file", command: "conftest test main.tf --policy policy/" },
      { purpose: "Test current directory", command: "conftest test . --policy policy/" },
      { purpose: "Test all namespaces", command: "conftest test . --policy policy/ --all-namespaces" },
      { purpose: "Display version", command: "conftest --version" },
      { purpose: "Test plan JSON", command: "conftest test tfplan.json -p policy/" },
      { purpose: "Treat warnings as failures", command: "conftest test tfplan.json --fail-on-warn" },
      { purpose: "GitHub annotations output", command: "conftest test tfplan.json -o github" },
      { purpose: "Run policy unit tests", command: "conftest verify -p policy/" },
    ],
    example: {
      command: "conftest test tfplan.json -p policy/",
      output: `WARN - tfplan.json - main - aws_s3_bucket.app_storage: consider lifecycle rules for cost control
FAIL - tfplan.json - main - aws_s3_bucket.app_storage: missing required tag 'Owner'

3 tests, 1 passed, 1 warning, 1 failure, 0 exceptions`,
    },
    advantages: ["Parses HCL, JSON, YAML, Dockerfile, INI and more", "deny / warn / violation semantics", "Test-runner style output for CI", "Policies can be pulled from OCI registries"],
    limitations: ["Raw HCL parsing doesn't resolve variables – test the plan JSON for accuracy", "You still have to author policies", "Policy namespaces need care (--namespace / --all-namespaces)"],
    whenInWorkflow: "After terraform plan → terraform show -json, as the policy gate that decides whether apply may proceed.",
    gha: `- name: Conftest policy gate
  run: |
    terraform show -json tfplan > tfplan.json
    docker run --rm -v "$PWD:/project" openpolicyagent/conftest \\
      test tfplan.json -p policy/ -o github`,
    ghaSource: "demo",
    keywords: ["rego", "opa", "policy testing", "deny", "warn"],
  },

  // ───────────────────────────── Container Security
  {
    slug: "trivy",
    name: "Trivy",
    category: "Container Security",
    stage: "security",
    tagline: "All-in-one scanner: images, filesystems, IaC, SBOM",
    status: "reference",
    statusDetail: "Listed under '05 — Container Security' in the Tools Workflow diagram (docs/01). The repo's tfsec guide notes tfsec is joining the Trivy family. Not configured in K_Test_2.",
    docsPath: "docs/01-KNIGHT_TF_Fundamentals_Guide.md",
    website: "https://trivy.dev/",
    what: "Trivy scans container images, filesystems, git repositories and Kubernetes clusters for OS/library vulnerabilities (CVEs), IaC misconfigurations, secrets and licenses, and can generate SBOMs.",
    why: "One tool covers what would otherwise need several: CVE scanning for images you deploy, misconfiguration scanning for Terraform (the tfsec engine lives here now), and SBOM generation for supply-chain requirements.",
    install: [
      { platform: "Homebrew", command: "brew install trivy" },
      { platform: "Docker", command: "docker run --rm aquasec/trivy:latest --version" },
      { platform: "Install script", command: "curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sh -s -- -b /usr/local/bin" },
    ],
    commands: [
      { purpose: "Scan an image", command: "trivy image nginx:1.25" },
      { purpose: "Only HIGH/CRITICAL, fail build", command: "trivy image --severity HIGH,CRITICAL --exit-code 1 myapp:latest" },
      { purpose: "Skip vulns without a fix", command: "trivy image --ignore-unfixed myapp:latest" },
      { purpose: "Scan Terraform misconfigurations", command: "trivy config terraform/" },
      { purpose: "Filesystem: vulns + secrets + misconfig", command: "trivy fs --scanners vuln,secret,misconfig ." },
      { purpose: "SARIF for code scanning", command: "trivy fs --format sarif -o trivy.sarif ." },
      { purpose: "Generate CycloneDX SBOM", command: "trivy image --format cyclonedx -o sbom.json myapp:latest" },
    ],
    example: {
      command: "trivy config terraform/stage",
      output: `main.tf (terraform)

Tests: 9 (SUCCESSES: 7, FAILURES: 2)
Failures: 2 (UNKNOWN: 0, LOW: 1, MEDIUM: 0, HIGH: 1, CRITICAL: 0)

AVD-AWS-0089 (LOW): Bucket has logging disabled
═══════════════════════════════════════════════
 main.tf:17-26
───────────────────────────────────────────────
  17 ┌ resource "aws_s3_bucket" "app_storage" {

AVD-AWS-0132 (HIGH): Bucket does not encrypt data with a customer managed key.
═══════════════════════════════════════════════
 main.tf:37-45`,
    },
    advantages: ["Images, filesystems, repos, IaC, K8s and SBOM in one binary", "Fast with a local vulnerability DB cache", "Absorbs the tfsec rule set ('trivy config')", "Excellent CI integration and SARIF output"],
    limitations: ["Vulnerability DB download needed (cache it in CI)", "CVE noise without --ignore-unfixed / .trivyignore", "Inline tfsec:ignore comments are honoured, but rule IDs differ (AVD-*)"],
    whenInWorkflow: "After building any container image (before pushing to a registry) and as an IaC/filesystem scan in the security stage.",
    gha: `- name: Trivy IaC + filesystem scan
  uses: aquasecurity/trivy-action@0.28.0
  with:
    scan-type: fs
    scanners: vuln,secret,misconfig
    severity: HIGH,CRITICAL
    format: sarif
    output: trivy.sarif
    exit-code: "1"`,
    ghaSource: "demo",
    keywords: ["cve", "vulnerability", "container", "image", "sbom"],
  },

  // ───────────────────────────── Cloud Security
  {
    slug: "prowler",
    name: "Prowler",
    category: "Cloud Security",
    stage: "deploy",
    tagline: "Cloud security posture assessment (CSPM)",
    status: "reference",
    statusDetail: "Listed under '08 — Cloud Security' (AWS) in the Tools Workflow diagram (docs/01). Not configured in K_Test_2.",
    docsPath: "docs/01-KNIGHT_TF_Fundamentals_Guide.md",
    website: "https://prowler.com/",
    what: "Prowler audits live cloud accounts (AWS, Azure, GCP, Kubernetes, M365) with hundreds of checks and maps results to frameworks such as CIS, NIST 800-53, PCI-DSS and ISO 27001.",
    why: "Static scanners only see code. Prowler checks what is actually deployed – including drift, click-ops changes and account-level settings (root MFA, CloudTrail) that Terraform in this repo never touches.",
    install: [
      { platform: "pip", command: "pip install prowler" },
      { platform: "Homebrew", command: "brew install prowler" },
      { platform: "Docker", command: "docker run -ti --rm toniblyx/prowler:latest aws --help" },
    ],
    commands: [
      { purpose: "Full AWS assessment", command: "prowler aws" },
      { purpose: "Only S3 and IAM services", command: "prowler aws --services s3 iam" },
      { purpose: "CIS benchmark", command: "prowler aws --compliance cis_2.0_aws" },
      { purpose: "Specific checks", command: "prowler aws --checks s3_bucket_default_encryption s3_bucket_server_access_logging_enabled" },
      { purpose: "Critical + high only", command: "prowler aws --severity critical high" },
      { purpose: "Azure (Azure CLI auth)", command: "prowler azure --az-cli-auth" },
      { purpose: "Output formats", command: "prowler aws --output-formats csv json-ocsf html" },
    ],
    example: {
      command: "prowler aws --services s3 --region us-east-1",
      output: `Executing 18 checks, please wait...

  - PASS  s3_bucket_default_encryption              knight-raw-stage-storage
  - PASS  s3_bucket_level_public_access_block       knight-raw-stage-storage
  - PASS  s3_bucket_object_versioning               knight-raw-stage-storage
  - FAIL  s3_bucket_server_access_logging_enabled   knight-raw-stage-storage
  - FAIL  s3_bucket_secure_transport_policy         knight-raw-stage-storage

Overview Results:
╭────────────────┬───────────────┬───────────╮
│ 72.2% (13) Pass│ 27.8% (5) Fail│ 0 Muted   │
╰────────────────┴───────────────┴───────────╯`,
    },
    advantages: ["Assesses real deployed state, not just code", "Hundreds of checks with compliance mapping", "Multi-cloud (AWS, Azure, GCP, K8s)", "HTML/CSV/OCSF reports for auditors"],
    limitations: ["Needs read-only cloud credentials (prefer OIDC role)", "Runs after deployment – findings arrive later", "Full account scans take minutes"],
    whenInWorkflow: "Post-deploy: after terraform apply and on a schedule to detect drift and account-level misconfigurations.",
    gha: `permissions:
  id-token: write
  contents: read
steps:
  - uses: aws-actions/configure-aws-credentials@v4
    with:
      role-to-assume: \${{ vars.AWS_AUDIT_ROLE_ARN }}
      aws-region: us-east-1
  - run: pip install prowler
  - run: prowler aws --services s3 iam --output-formats html json-ocsf`,
    ghaSource: "demo",
    keywords: ["cspm", "aws", "azure", "cis", "audit", "drift"],
  },

  // ───────────────────────────── Kubernetes Security
  {
    slug: "kubescape",
    name: "Kubescape",
    category: "Kubernetes Security",
    stage: "deploy",
    tagline: "Kubernetes security posture & manifest scanning",
    status: "reference",
    statusDetail: "Listed under '07 — Kubernetes Security' (AKS/EKS) in the Tools Workflow diagram (docs/01). K_Test_2 contains no Kubernetes resources.",
    docsPath: "docs/01-KNIGHT_TF_Fundamentals_Guide.md",
    website: "https://kubescape.io/",
    what: "Kubescape scans Kubernetes clusters, YAML manifests and Helm charts against frameworks like NSA-CISA, MITRE ATT&CK and CIS, producing a risk/compliance score and per-control results (C-00xx).",
    why: "When Terraform provisions AKS or EKS, workloads deployed on top need their own gate: privileged containers, missing resource limits or writable root filesystems are invisible to Terraform scanners.",
    install: [
      { platform: "Install script", command: "curl -s https://raw.githubusercontent.com/kubescape/kubescape/master/install.sh | /bin/bash" },
      { platform: "Homebrew", command: "brew install kubescape" },
      { platform: "kubectl krew", command: "kubectl krew install kubescape" },
    ],
    commands: [
      { purpose: "Scan current cluster", command: "kubescape scan" },
      { purpose: "NSA framework", command: "kubescape scan framework nsa" },
      { purpose: "MITRE ATT&CK framework", command: "kubescape scan framework mitre" },
      { purpose: "Scan manifests before deploy", command: "kubescape scan k8s/*.yaml" },
      { purpose: "Single control", command: "kubescape scan control C-0057" },
      { purpose: "Fail below a score", command: "kubescape scan framework nsa --compliance-threshold 80" },
      { purpose: "SARIF output", command: "kubescape scan k8s/ --format sarif --output kubescape.sarif" },
    ],
    example: {
      command: "kubescape scan framework nsa k8s/deployment.yaml",
      output: `Controls: 24 (Failed: 4, Passed: 18, Action Required: 2)

┌──────────┬────────────────────────────────────┬──────────────────┬───────────────┐
│ Severity │ Control name                       │ Failed resources │ Compliance    │
├──────────┼────────────────────────────────────┼──────────────────┼───────────────┤
│ High     │ Privileged container (C-0057)      │ 1                │ 0%            │
│ Medium   │ Non-root containers (C-0013)       │ 1                │ 0%            │
│ Medium   │ Allow privilege escalation (C-0016)│ 1                │ 0%            │
│ Low      │ Immutable container filesystem     │ 1                │ 0%            │
└──────────┴────────────────────────────────────┴──────────────────┴───────────────┘

Compliance score: 71.43%`,
    },
    advantages: ["Shift-left (YAML/Helm) and runtime (cluster) scanning", "Multiple frameworks with a single score", "Remediation guidance per control", "CNCF project"],
    limitations: ["Only relevant when Kubernetes is in scope", "Cluster scans need kubeconfig access", "Score thresholds need tuning per team"],
    whenInWorkflow: "Environment-specific: run on manifests before kubectl/Helm deploys and against AKS/EKS clusters after provisioning.",
    gha: `- name: Kubescape
  uses: kubescape/github-action@main
  with:
    files: k8s/
    frameworks: nsa,mitre
    format: sarif
    outputFile: kubescape.sarif
    complianceThreshold: 80`,
    ghaSource: "demo",
    keywords: ["kubernetes", "aks", "eks", "nsa", "mitre", "helm"],
  },

  // ───────────────────────────── Documentation & Code Quality
  {
    slug: "terraform-docs",
    name: "terraform-docs",
    category: "Documentation & Code Quality",
    stage: "design",
    tagline: "Generate module documentation from code",
    status: "documented",
    statusDetail: "Documented in docs/01 and docs/Installation_Guide/07. Listed in the README hooks but not in .pre-commit-config.yaml.",
    docsPath: "docs/Installation_Guide/07-Terraform_Docs_Installation_Guide.md",
    website: "https://terraform-docs.io/",
    what: "terraform-docs reads a module's variables, outputs, providers, requirements and resources and renders them as Markdown tables, JSON, YAML, AsciiDoc and more – optionally injecting into README.md.",
    why: "Module documentation drifts the moment someone adds a variable. Generating it from code keeps the s3-bucket module's README accurate on every commit.",
    install: [
      { platform: "Homebrew", command: "brew install terraform-docs" },
      { platform: "Chocolatey (Windows)", command: "choco install terraform-docs" },
      { platform: "Go", command: "go install github.com/terraform-docs/terraform-docs@latest" },
    ],
    commands: [
      { purpose: "Generate Markdown", command: "terraform-docs markdown table ." },
      { purpose: "Update README.md", command: "terraform-docs markdown table . > README.md" },
      { purpose: "Output JSON", command: "terraform-docs json ." },
      { purpose: "Output YAML", command: "terraform-docs yaml ." },
      { purpose: "Generate AsciiDoc", command: "terraform-docs asciidoc ." },
      { purpose: "Inject between markers", command: "terraform-docs markdown table --output-file README.md --output-mode inject ." },
    ],
    example: {
      command: "terraform-docs markdown table terragrunt/modules/s3-bucket",
      output: `## Requirements

| Name | Version |
|------|---------|
| terraform | >= 1.5.0 |
| aws | ~> 5.0 |`,
    },
    advantages: ["Docs always match code", "Many output formats", "Inject mode preserves hand-written README sections", "Pre-commit and GitHub Action available"],
    limitations: ["Only as good as variable/output descriptions", "Doesn't explain architecture or intent", "Commits from CI need write permission"],
    whenInWorkflow: "Design stage and on every module change (pre-commit or a CI job that commits the updated README).",
    gha: `- name: Render terraform docs
  uses: terraform-docs/gh-actions@v1
  with:
    working-dir: terragrunt/modules/s3-bucket
    output-file: README.md
    output-method: inject
    git-push: "true"`,
    ghaSource: "demo",
    keywords: ["documentation", "readme", "markdown", "module"],
  },
  {
    slug: "pre-commit",
    name: "pre-commit",
    category: "Documentation & Code Quality",
    stage: "design",
    tagline: "Run quality gates before every git commit",
    status: "implemented",
    statusDetail: ".pre-commit-config.yaml uses antonbabenko/pre-commit-terraform v1.80.0 with terraform_fmt, terraform_validate, tflint and tfsec.",
    docsPath: "docs/01-KNIGHT_TF_Fundamentals_Guide.md",
    website: "https://pre-commit.com/",
    what: "pre-commit is a framework that installs git hooks from a YAML config. Each hook (fmt, validate, linters, scanners) runs on staged files and blocks the commit if it fails.",
    why: "Fast feedback on the developer's machine: formatting and obvious security issues never reach the remote. KNIGHT uses it as its local quality gate.",
    install: [
      { platform: "pip (documented in KNIGHT)", command: "pip install pre-commit" },
      { platform: "Install git hooks", command: "pre-commit install" },
      { platform: "Homebrew", command: "brew install pre-commit" },
    ],
    commands: [
      { purpose: "Install Git Hooks", command: "pre-commit install" },
      { purpose: "Run Against All Files", command: "pre-commit run --all-files" },
      { purpose: "Run Specific Hook", command: "pre-commit run terraform_fmt --all-files" },
      { purpose: "Update Hooks", command: "pre-commit autoupdate" },
      { purpose: "Skip one hook (emergency)", command: "SKIP=tfsec git commit -m 'wip'" },
    ],
    example: {
      command: "pre-commit run --all-files",
      output: `Terraform fmt............................................................Passed
Terraform validate.......................................................Passed
Terraform validate with tflint...........................................Passed
Terraform validate with tfsec (deprecated, use "terraform_trivy")........Passed`,
    },
    advantages: ["Blocks bad commits locally in seconds", "Versioned, reproducible hook config in the repo", "Huge hook ecosystem (pre-commit-terraform)", "Same config usable in CI (pre-commit/action)"],
    limitations: ["Developers can bypass with --no-verify – CI must re-check", "Every developer needs the underlying tools installed", "Slow hooks hurt adoption"],
    whenInWorkflow: "Before every commit (local), and optionally in CI as a consistency check.",
    gha: `- uses: actions/setup-python@v5
  with:
    python-version: "3.12"
- uses: pre-commit/action@v3.0.1
  with:
    extra_args: --all-files`,
    ghaSource: "demo",
    keywords: ["git hooks", "quality gate", "local", "commit"],
  },

  // ───────────────────────────── Infrastructure Management
  {
    slug: "terragrunt",
    name: "Terragrunt",
    category: "Infrastructure Management",
    stage: "design",
    tagline: "DRY wrapper for multi-environment Terraform",
    status: "implemented",
    statusDetail: "terragrunt/ root config + stage/prod children + shared s3-bucket module; terragrunt-pipeline.yml runs run-all plan/apply with gruntwork-io/terragrunt-action@v2 (Terragrunt 0.67.16).",
    docsPath: "terragrunt/README.md",
    website: "https://terragrunt.gruntwork.io/",
    what: "Terragrunt wraps Terraform to keep configuration DRY: a root terragrunt.hcl generates the backend and provider for every environment, children supply only their inputs, and run-all orchestrates many modules with dependency ordering.",
    why: "KNIGHT shows the problem directly: raw Terraform needs a hand-written backend.tf per environment plus a bootstrap script. Terragrunt defines the backend once, auto-creates the S3 bucket and lock table, and derives each state key from the folder path.",
    install: [
      { platform: "Homebrew", command: "brew install terragrunt" },
      { platform: "Chocolatey (Windows)", command: "choco install terragrunt" },
      { platform: "GitHub Actions (used in KNIGHT)", command: "uses: gruntwork-io/terragrunt-action@v2" },
    ],
    commands: [
      { purpose: "Initialize Terraform using Terragrunt", command: "terragrunt init" },
      { purpose: "Generate execution plan", command: "terragrunt plan" },
      { purpose: "Apply infrastructure", command: "terragrunt apply" },
      { purpose: "Run command across all modules (≤ 0.7x, used in CI)", command: "terragrunt run-all plan" },
      { purpose: "Apply all modules (≤ 0.7x)", command: "terragrunt run-all apply" },
      { purpose: "New syntax (used in terragrunt/README.md)", command: "terragrunt run --all plan" },
      { purpose: "Destroy all modules", command: "terragrunt run --all destroy" },
      { purpose: "Format all Terragrunt files", command: "terragrunt hclfmt" },
    ],
    example: {
      command: "cd terragrunt && terragrunt run-all plan",
      output: `INFO[0000] The stack at /terragrunt will be processed in the following order for command plan:
Group 1
- Module /terragrunt/prod
- Module /terragrunt/stage

INFO[0001] Remote state S3 bucket knight-tfstate-<account-id> does not exist. Creating...
INFO[0004] Lock table knight-terragrunt-locks does not exist in DynamoDB. Creating...
...
[stage] Plan: 4 to add, 0 to change, 0 to destroy.
[prod]  Plan: 4 to add, 0 to change, 0 to destroy.`,
    },
    advantages: ["Backend and provider defined once (generate blocks)", "Auto-provisions S3 state bucket + DynamoDB lock table", "State keys derived from folder path", "run-all orchestration with dependency graph"],
    limitations: ["Extra tool and abstraction to learn and debug", "CLI syntax changed (run-all → run --all) across versions", "Smaller ecosystem than Terraform"],
    whenInWorkflow: "Design (structure) and Deploy (orchestration): replaces direct terraform calls in multi-environment pipelines.",
    gha: `# From .github/workflows/terragrunt-pipeline.yml (K_Test_2)
- name: Terragrunt run-all plan
  uses: gruntwork-io/terragrunt-action@v2
  with:
    tf_version: \${{ env.tf_version }}
    tg_version: \${{ env.tg_version }}
    tg_dir: \${{ env.working_dir }}
    tg_command: "run-all plan"`,
    ghaSource: "repo",
    keywords: ["dry", "remote state", "run-all", "multi-environment", "hcl"],
  },
];

export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug);
