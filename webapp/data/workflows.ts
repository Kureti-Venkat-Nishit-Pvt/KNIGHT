/**
 * Tool-specific workflow diagrams. Each tool has its own steps, its own
 * failure/remediation path and its own command variations whose (simulated)
 * outcome decides which path lights up in the diagram.
 */

export type StepKind = "input" | "process" | "decision" | "output";

export interface WStep {
  id: string;
  label: string;
  detail: string;
  kind: StepKind;
}

export interface Variation {
  label: string;
  command: string;
  outcome: "pass" | "fail" | "warn";
  output: string;
  note: string;
}

export interface WorkflowDef {
  slug: string;
  title: string;
  summary: string;
  steps: WStep[];
  failLabel: string;
  remediation: string[];
  /** id of the step remediation loops back to */
  loopTo: string;
  passLabel: string;
  variations: Variation[];
}

export const WORKFLOWS: WorkflowDef[] = [
  {
    slug: "checkov",
    title: "Checkov Workflow",
    summary: "Terraform files → Checkov scan → security findings → remediation.",
    steps: [
      { id: "src", label: "Terraform files", detail: "terraform/stage/*.tf or a plan JSON (terraform show -json tfplan).", kind: "input" },
      { id: "parse", label: "Build resource graph", detail: "Checkov parses HCL into a graph so CKV2_* checks can follow references between resources (e.g. bucket ↔ public-access-block).", kind: "process" },
      { id: "scan", label: "Run CKV policies", detail: "1,000+ built-in policies evaluated against each resource; inline #checkov:skip comments are honoured.", kind: "process" },
      { id: "gate", label: "Failed checks?", detail: "Exit code 1 if any check fails (unless --soft-fail).", kind: "decision" },
    ],
    failLabel: "Security findings (CKV IDs)",
    remediation: ["Read the CKV guideline link", "Fix the resource (or add #checkov:skip=CKV_ID:reason)", "Re-run checkov -d ."],
    loopTo: "src",
    passLabel: "Proceed to terraform plan",
    variations: [
      {
        label: "Scan repo Terraform (strict)",
        command: "checkov -d terraform/stage --framework terraform --compact",
        outcome: "fail",
        output: `Passed checks: 7, Failed checks: 5, Skipped checks: 0
Check: CKV_AWS_18  FAILED  aws_s3_bucket.app_storage  (access logging)
Check: CKV_AWS_145 FAILED  aws_s3_bucket.app_storage  (KMS by default)
Check: CKV_AWS_144 FAILED  aws_s3_bucket.app_storage  (cross-region replication)
Check: CKV2_AWS_61 FAILED  aws_s3_bucket.app_storage  (lifecycle configuration)
Check: CKV2_AWS_62 FAILED  aws_s3_bucket.app_storage  (event notifications)`,
        note: "The repo enables versioning, SSE and public-access-block, so those checks pass. Strict defaults still flag 5 demo-irrelevant controls.",
      },
      {
        label: "Skip accepted demo risks",
        command: "checkov -d terraform/stage --skip-check CKV_AWS_18,CKV_AWS_145,CKV_AWS_144,CKV2_AWS_61,CKV2_AWS_62",
        outcome: "pass",
        output: `Passed checks: 7, Failed checks: 0, Skipped checks: 5`,
        note: "Equivalent to the repo's tfsec:ignore annotations – accepted risks documented explicitly.",
      },
      {
        label: "Report only (soft fail)",
        command: "checkov -d terraform/ --soft-fail -o sarif --output-file-path checkov-results",
        outcome: "warn",
        output: `Passed checks: 18, Failed checks: 10, Skipped checks: 0
SARIF report written to checkov-results/results_sarif.sarif
Exit code: 0 (soft-fail)`,
        note: "Useful when introducing Checkov: findings are uploaded to code scanning without blocking merges.",
      },
    ],
  },
  {
    slug: "gitleaks",
    title: "Gitleaks Workflow",
    summary: "Repository scan → secret detection → findings → remediation.",
    steps: [
      { id: "src", label: "Repository / staged diff", detail: "Full git history (detect) or only staged changes (protect --staged).", kind: "input" },
      { id: "rules", label: "Apply rules + entropy", detail: "Regex rules (aws-access-token, github-pat, private-key…) combined with Shannon entropy.", kind: "process" },
      { id: "allow", label: "Allowlists & baseline", detail: ".gitleaks.toml allowlists and --baseline-path filter known/accepted findings.", kind: "process" },
      { id: "gate", label: "Leaks found?", detail: "Exit code 1 when any un-allowlisted secret is found.", kind: "decision" },
    ],
    failLabel: "Secret findings",
    remediation: ["Revoke / rotate the credential immediately", "Remove it from code and history (git filter-repo)", "Move it to GitHub Secrets or OIDC", "Re-scan"],
    loopTo: "src",
    passLabel: "Continue pipeline",
    variations: [
      {
        label: "Staged change with a key",
        command: "gitleaks protect --staged -v",
        outcome: "fail",
        output: `Finding:     access_key = "REDACTED"
RuleID:      aws-access-token
File:        terraform/stage/provider.tf
Line:        3
WRN leaks found: 1`,
        note: "Blocks the commit before the secret ever enters history.",
      },
      {
        label: "Clean history",
        command: "gitleaks detect --source . --redact",
        outcome: "pass",
        output: `INF 41 commits scanned.
INF scan completed in 312ms
INF no leaks found`,
        note: "Uses repository secrets via ${{ secrets.* }} – nothing hardcoded.",
      },
      {
        label: "SARIF to code scanning",
        command: "gitleaks detect --report-format sarif --report-path gitleaks.sarif --exit-code 0",
        outcome: "warn",
        output: `WRN leaks found: 2
INF report written to gitleaks.sarif`,
        note: "Non-blocking mode for a first baseline run on an old repository.",
      },
    ],
  },
  {
    slug: "codeql",
    title: "CodeQL Workflow",
    summary: "Source code → database → queries → alerts → fix.",
    steps: [
      { id: "src", label: "Source & workflows", detail: "Scripts, application code and .github/workflows/*.yml (language: actions).", kind: "input" },
      { id: "db", label: "Create CodeQL database", detail: "Extracts an AST + data-flow model; compiled languages are built under tracing.", kind: "process" },
      { id: "query", label: "Run query suites", detail: "default, security-extended or security-and-quality query packs.", kind: "process" },
      { id: "gate", label: "Alerts above threshold?", detail: "Code scanning can block merging on error-level alerts via branch protection.", kind: "decision" },
    ],
    failLabel: "Code scanning alerts",
    remediation: ["Open the alert's data-flow path", "Sanitize / validate the tainted input", "Push fix – alert auto-closes"],
    loopTo: "src",
    passLabel: "Merge allowed",
    variations: [
      {
        label: "Workflow injection",
        command: "codeql database analyze db codeql/actions-queries --format=sarif-latest -o r.sarif",
        outcome: "fail",
        output: `actions/code-injection/critical  error  .github/workflows/pr-comment.yml:18
  Potential code injection in \${{ github.event.pull_request.title }}
1 result(s)`,
        note: "Untrusted PR titles interpolated into run: scripts are a classic Actions vulnerability.",
      },
      {
        label: "Python helpers clean",
        command: "codeql database analyze db codeql/python-queries --format=csv -o r.csv",
        outcome: "pass",
        output: `Interpreting results.
0 result(s)`,
        note: "e.g. scripts/render-mermaid-diagrams.py has no tainted sinks.",
      },
    ],
  },
  {
    slug: "tflint",
    title: "TFLint Workflow",
    summary: "Terraform configuration → lint checks → warnings/errors → code correction.",
    steps: [
      { id: "src", label: "Terraform configuration", detail: "*.tf files + .tflint.hcl config.", kind: "input" },
      { id: "init", label: "tflint --init", detail: "Downloads ruleset plugins declared in .tflint.hcl (e.g. tflint-ruleset-aws).", kind: "process" },
      { id: "lint", label: "Evaluate rules", detail: "Core terraform_* rules + provider rules such as aws_instance_invalid_type.", kind: "process" },
      { id: "gate", label: "Issues ≥ failure severity?", detail: "Default fails on any issue; tune with --minimum-failure-severity.", kind: "decision" },
    ],
    failLabel: "Lint warnings / errors",
    remediation: ["Fix invalid values / remove unused declarations", "tflint --fix for auto-fixable rules", "Re-run tflint"],
    loopTo: "src",
    passLabel: "Continue to security scans",
    variations: [
      {
        label: "Repo code (KNIGHT)",
        command: "tflint --chdir=terraform/stage",
        outcome: "pass",
        output: ``,
        note: "No output = no issues. KNIGHT's variables are typed, described and all used.",
      },
      {
        label: "Broken demo code",
        command: "tflint --recursive",
        outcome: "fail",
        output: `2 issue(s) found:
Warning: variable "legacy_az" is declared but not used (terraform_unused_declarations)
Error: "t2.superxl" is an invalid value as instance_type (aws_instance_invalid_type)`,
        note: "Demonstration code – validate would pass this, TFLint does not.",
      },
      {
        label: "Errors only",
        command: "tflint --recursive --minimum-failure-severity=error --format compact",
        outcome: "fail",
        output: `compute.tf:4:19: Error - "t2.superxl" is an invalid value as instance_type (aws_instance_invalid_type)`,
        note: "Warnings are still printed but only errors fail the job.",
      },
    ],
  },
  {
    slug: "opa",
    title: "OPA Workflow",
    summary: "Terraform plan JSON + Rego policy → decision → allow / deny.",
    steps: [
      { id: "plan", label: "terraform plan -out", detail: "Binary plan file containing proposed resource changes.", kind: "input" },
      { id: "json", label: "terraform show -json", detail: "Converts the plan into JSON that OPA can query (resource_changes[]).", kind: "process" },
      { id: "eval", label: "opa eval data.terraform.deny", detail: "Rego rules iterate over resource_changes and collect deny messages.", kind: "process" },
      { id: "gate", label: "deny set empty?", detail: "--fail-defined makes OPA exit non-zero when any deny is produced.", kind: "decision" },
    ],
    failLabel: "Policy violations",
    remediation: ["Read the deny message", "Change Terraform (add tag, change region…)", "Re-plan and re-evaluate"],
    loopTo: "plan",
    passLabel: "Plan approved by policy",
    variations: [
      {
        label: "Required tags policy",
        command: 'opa eval -d policy/ -i tfplan.json --format pretty "data.terraform.deny"',
        outcome: "fail",
        output: `[
  "aws_s3_bucket.app_storage: missing required tag 'Owner'"
]`,
        note: "KNIGHT tags Project, Environment, ManagedBy – an org policy requiring Owner would fail.",
      },
      {
        label: "Allowed region policy",
        command: 'opa eval -d policy/region.rego -i tfplan.json "data.terraform.deny"',
        outcome: "pass",
        output: `{
  "result": [{ "expressions": [{ "value": [], "text": "data.terraform.deny" }] }]
}`,
        note: "All KNIGHT resources target us-east-1.",
      },
      {
        label: "Unit-test the policies",
        command: "opa test policy/ -v",
        outcome: "pass",
        output: `policy/tags_test.rego:
data.terraform.test_deny_missing_owner: PASS (1.2ms)
data.terraform.test_allow_tagged_bucket: PASS (0.8ms)
PASS: 2/2`,
        note: "Policies are code – test them like code.",
      },
    ],
  },
  {
    slug: "conftest",
    title: "OPA + Conftest Workflow",
    summary: "Terraform plan → policy evaluation → pass/fail → deployment decision.",
    steps: [
      { id: "plan", label: "Terraform plan", detail: "terraform plan -out=tfplan && terraform show -json tfplan > tfplan.json", kind: "input" },
      { id: "load", label: "Load Rego policies", detail: "policy/*.rego – deny, warn and violation rules (namespace main by default).", kind: "process" },
      { id: "test", label: "conftest test", detail: "Evaluates every rule; warn results print but don't fail unless --fail-on-warn.", kind: "process" },
      { id: "gate", label: "Any FAIL?", detail: "Exit code 1 on any deny – this is the deployment decision point.", kind: "decision" },
    ],
    failLabel: "Deployment blocked",
    remediation: ["Fix the Terraform", "Or request a policy exception (reviewed PR to policy/)", "Re-run plan + conftest"],
    loopTo: "plan",
    passLabel: "Deployment allowed → apply",
    variations: [
      {
        label: "Plan violates policy",
        command: "conftest test tfplan.json -p policy/",
        outcome: "fail",
        output: `WARN - tfplan.json - main - aws_s3_bucket.app_storage: consider lifecycle rules
FAIL - tfplan.json - main - aws_s3_bucket.app_storage: missing required tag 'Owner'
3 tests, 1 passed, 1 warning, 1 failure, 0 exceptions`,
        note: "Pipeline stops before terraform apply.",
      },
      {
        label: "Compliant plan",
        command: "conftest test tfplan.json -p policy/ --all-namespaces",
        outcome: "pass",
        output: `3 tests, 3 passed, 0 warnings, 0 failures, 0 exceptions`,
        note: "Matches the docs' successful policy test output.",
      },
      {
        label: "Warnings as failures",
        command: "conftest test tfplan.json -p policy/ --fail-on-warn -o table",
        outcome: "fail",
        output: `┌─────────┬─────────────┬───────────┬────────────────────────────────────┐
│ RESULT  │    FILE     │ NAMESPACE │               MESSAGE              │
├─────────┼─────────────┼───────────┼────────────────────────────────────┤
│ warning │ tfplan.json │ main      │ consider lifecycle rules           │
│ success │ tfplan.json │ main      │ SUCCESS                            │
└─────────┴─────────────┴───────────┴────────────────────────────────────┘`,
        note: "Stricter gate for production environments.",
      },
    ],
  },
  {
    slug: "trivy",
    title: "Trivy Workflow",
    summary: "Source/container scan → vulnerability detection → severity classification → remediation.",
    steps: [
      { id: "src", label: "Image / filesystem / IaC", detail: "trivy image, trivy fs, trivy config – pick the target.", kind: "input" },
      { id: "db", label: "Update vulnerability DB", detail: "Downloads the Trivy DB (cache it between CI runs).", kind: "process" },
      { id: "detect", label: "Detect CVEs, secrets, misconfig", detail: "OS packages + language libraries matched to advisories; IaC checked with AVD rules.", kind: "process" },
      { id: "classify", label: "Severity ≥ threshold?", detail: "--severity HIGH,CRITICAL --exit-code 1 turns findings into a gate.", kind: "decision" },
    ],
    failLabel: "Vulnerabilities by severity",
    remediation: ["Upgrade the base image / package to the fixed version", "Rebuild the image", "Add justified entries to .trivyignore", "Re-scan"],
    loopTo: "src",
    passLabel: "Push image to registry",
    variations: [
      {
        label: "Image with critical CVE",
        command: "trivy image --severity HIGH,CRITICAL --exit-code 1 knight-tools:1.0",
        outcome: "fail",
        output: `knight-tools:1.0 (debian 12.4)
Total: 2 (HIGH: 1, CRITICAL: 1)
│ xz-utils │ CVE-2024-3094 │ CRITICAL │ 5.6.0-0.2 │ 5.6.1+really5.4.5-1 │
│ curl     │ CVE-2023-38545│ HIGH     │ 7.88.1-10 │ 7.88.1-10+deb12u4   │`,
        note: "Illustrative image name and versions.",
      },
      {
        label: "Repo Terraform (config)",
        command: "trivy config --severity HIGH,CRITICAL terraform/stage",
        outcome: "pass",
        output: `main.tf (terraform)
Tests: 9 (SUCCESSES: 7, FAILURES: 0)
Failures: 0 (HIGH: 0, CRITICAL: 0)  — 2 findings ignored via tfsec:ignore`,
        note: "Trivy honours KNIGHT's inline tfsec:ignore annotations.",
      },
      {
        label: "Ignore unfixed",
        command: "trivy image --ignore-unfixed --severity CRITICAL knight-tools:1.1",
        outcome: "pass",
        output: `knight-tools:1.1 (debian 12.8)
Total: 0 (CRITICAL: 0)`,
        note: "Only actionable vulnerabilities (with a fix) are reported.",
      },
    ],
  },
  {
    slug: "terragrunt",
    title: "Terragrunt Workflow",
    summary: "Root configuration → environment configuration → module dependency → Terraform execution.",
    steps: [
      { id: "root", label: "Root terragrunt.hcl", detail: "remote_state (S3 + DynamoDB), generate \"provider\", shared inputs { project, aws_region }.", kind: "input" },
      { id: "env", label: "Environment terragrunt.hcl", detail: "include \"root\" + terraform.source = ../modules//s3-bucket + inputs { environment }.", kind: "process" },
      { id: "dep", label: "Resolve dependency graph", detail: "run-all groups modules; stage and prod have no dependencies → Group 1, parallel.", kind: "process" },
      { id: "tf", label: "Generate backend.tf/provider.tf → terraform", detail: "State key = path_relative_to_include() → stage/terraform.tfstate, prod/terraform.tfstate.", kind: "decision" },
    ],
    failLabel: "Module failed",
    remediation: ["Inspect the failing module's log prefix ([stage] / [prod])", "Fix module or inputs", "Re-run terragrunt run-all plan"],
    loopTo: "env",
    passLabel: "All environments planned/applied",
    variations: [
      {
        label: "CI: run-all plan (0.67.16)",
        command: "terragrunt run-all plan",
        outcome: "pass",
        output: `Group 1
- Module /terragrunt/prod
- Module /terragrunt/stage
[stage] Plan: 4 to add, 0 to change, 0 to destroy.
[prod]  Plan: 4 to add, 0 to change, 0 to destroy.`,
        note: "Exactly what terragrunt-pipeline.yml runs on pull requests and pushes.",
      },
      {
        label: "Docs: run --all init",
        command: "terragrunt run --all init",
        outcome: "pass",
        output: `[stage] Terraform has been successfully initialized!
[prod]  Terraform has been successfully initialized!`,
        note: "New CLI syntax used in terragrunt/README.md.",
      },
      {
        label: "Single environment",
        command: "cd terragrunt/stage && terragrunt plan",
        outcome: "pass",
        output: `Plan: 4 to add, 0 to change, 0 to destroy.`,
        note: "Run one environment without touching the other.",
      },
    ],
  },
  {
    slug: "tfsec",
    title: "tfsec Workflow",
    summary: "Terraform files → rule evaluation → inline ignores → severity results.",
    steps: [
      { id: "src", label: "Terraform + modules", detail: "Resolves variables, locals and local modules before scanning.", kind: "input" },
      { id: "rules", label: "Evaluate AWS rules", detail: "e.g. aws-s3-enable-versioning, aws-s3-enable-bucket-encryption, aws-s3-block-public-acls.", kind: "process" },
      { id: "ignore", label: "Apply tfsec:ignore", detail: "KNIGHT ignores aws-s3-enable-bucket-logging and aws-s3-encryption-customer-key with reasons.", kind: "process" },
      { id: "gate", label: "Problems ≥ min severity?", detail: "Non-zero exit on any remaining finding.", kind: "decision" },
    ],
    failLabel: "Security problems",
    remediation: ["Fix the resource", "Or add tfsec:ignore:<rule> <justification>", "Commit again (pre-commit re-runs)"],
    loopTo: "src",
    passLabel: "Commit accepted",
    variations: [
      {
        label: "KNIGHT stage (as committed)",
        command: "tfsec terraform/stage",
        outcome: "pass",
        output: `passed 7 · ignored 2 · critical 0 · high 0 · medium 0 · low 0
No problems detected!`,
        note: "The two inline ignores are the repo's documented accepted risks.",
      },
      {
        label: "Include ignored",
        command: "tfsec terraform/stage --include-ignored",
        outcome: "warn",
        output: `Result #1 MEDIUM Bucket does not have logging enabled (aws-s3-enable-bucket-logging) [ignored]
Result #2 HIGH Bucket does not encrypt data with a customer managed key (aws-s3-encryption-customer-key) [ignored]`,
        note: "Audit view – shows what has been suppressed.",
      },
      {
        label: "Remove versioning (demo)",
        command: "tfsec terraform/stage",
        outcome: "fail",
        output: `Result #1 MEDIUM Bucket does not have versioning enabled
  aws-s3-enable-versioning
1 potential problem(s) detected.`,
        note: "Demonstration: what happens if aws_s3_bucket_versioning were deleted.",
      },
    ],
  },
  {
    slug: "terrascan",
    title: "Terrascan Workflow",
    summary: "IaC → Rego policy pack → violations by severity → compliance report.",
    steps: [
      { id: "src", label: "IaC directory", detail: "-i terraform (or k8s, helm, kustomize, docker).", kind: "input" },
      { id: "policies", label: "Load policy pack", detail: "-t aws selects the AWS Rego policies (downloaded by terrascan init).", kind: "process" },
      { id: "scan", label: "Evaluate Rego policies", detail: "Policies validated, violations collected with severity and line.", kind: "process" },
      { id: "gate", label: "Violations?", detail: "Exit code 3 when violations are found.", kind: "decision" },
    ],
    failLabel: "Compliance violations",
    remediation: ["Fix the flagged resource", "Or skip with #ts:skip=<rule> <reason>", "Re-scan"],
    loopTo: "src",
    passLabel: "Compliant",
    variations: [
      {
        label: "AWS policy pack",
        command: "terrascan scan -i terraform -t aws -d terraform/stage",
        outcome: "fail",
        output: `Policies Validated  : 146
Violated Policies   : 2
Medium : 1   High : 1`,
        note: "Logging and customer-managed-key findings (same accepted risks as tfsec).",
      },
      {
        label: "JUnit for CI",
        command: "terrascan scan -i terraform -o junit-xml > terrascan.xml",
        outcome: "warn",
        output: `<testsuites name="TERRASCAN_POLICY_SUITES" tests="146" failures="2">`,
        note: "Renders as test results in CI dashboards.",
      },
    ],
  },
  {
    slug: "prowler",
    title: "Prowler Workflow",
    summary: "Live cloud account → checks → compliance mapping → findings → remediation.",
    steps: [
      { id: "auth", label: "Assume read-only role", detail: "Prefer GitHub OIDC → SecurityAudit / ViewOnlyAccess role.", kind: "input" },
      { id: "checks", label: "Run service checks", detail: "s3, iam, cloudtrail, ec2… across selected regions.", kind: "process" },
      { id: "map", label: "Map to frameworks", detail: "CIS, NIST 800-53, ISO 27001, PCI-DSS.", kind: "process" },
      { id: "gate", label: "FAIL findings?", detail: "Exit code 3 on failed checks (configurable).", kind: "decision" },
    ],
    failLabel: "Posture findings",
    remediation: ["Fix in Terraform (not the console!)", "terraform apply through the pipeline", "Re-run Prowler to verify"],
    loopTo: "auth",
    passLabel: "Posture compliant",
    variations: [
      {
        label: "S3 checks on KNIGHT buckets",
        command: "prowler aws --services s3 --region us-east-1",
        outcome: "fail",
        output: `PASS s3_bucket_default_encryption            knight-raw-stage-storage
PASS s3_bucket_level_public_access_block     knight-raw-stage-storage
FAIL s3_bucket_server_access_logging_enabled knight-raw-stage-storage
FAIL s3_bucket_secure_transport_policy       knight-raw-stage-storage`,
        note: "Illustrative: logging is an accepted demo risk; TLS-only bucket policy isn't declared in the repo.",
      },
      {
        label: "CIS compliance",
        command: "prowler aws --compliance cis_2.0_aws --output-formats html",
        outcome: "warn",
        output: `CIS 2.0 AWS: 78.4% compliant (91/116 requirements)
HTML report: output/prowler-output-<account>-<date>.html`,
        note: "Account-level controls (root MFA, CloudTrail) are outside this repo's Terraform.",
      },
    ],
  },
  {
    slug: "kubescape",
    title: "Kubescape Workflow",
    summary: "Manifests / cluster → framework controls → risk score → hardening.",
    steps: [
      { id: "src", label: "YAML / Helm / cluster", detail: "Shift-left on manifests, or scan a live AKS/EKS cluster.", kind: "input" },
      { id: "fw", label: "Select framework", detail: "NSA-CISA, MITRE ATT&CK, CIS benchmark.", kind: "process" },
      { id: "controls", label: "Evaluate controls", detail: "C-0057 privileged, C-0013 non-root, C-0016 privilege escalation, C-0009 limits…", kind: "process" },
      { id: "gate", label: "Score ≥ threshold?", detail: "--compliance-threshold fails the job below the target score.", kind: "decision" },
    ],
    failLabel: "Failed controls",
    remediation: ["Add securityContext (runAsNonRoot, readOnlyRootFilesystem…)", "Set resource requests/limits", "Re-scan manifests"],
    loopTo: "src",
    passLabel: "Deploy to cluster",
    variations: [
      {
        label: "Insecure deployment",
        command: "kubescape scan framework nsa k8s/ --compliance-threshold 80",
        outcome: "fail",
        output: `Failed: 4 · Passed: 18
Compliance score: 71.43%  (threshold 80%) → FAIL`,
        note: "Environment-specific: only applies where Kubernetes is involved (not in K_Test_2).",
      },
      {
        label: "Hardened deployment",
        command: "kubescape scan framework nsa k8s/ --compliance-threshold 80",
        outcome: "pass",
        output: `Failed: 0 · Passed: 22
Compliance score: 95.65%  (threshold 80%) → PASS`,
        note: "After adding securityContext and resource limits.",
      },
    ],
  },
  {
    slug: "terraform-docs",
    title: "terraform-docs Workflow",
    summary: "Module code → parse variables/outputs → render → README updated.",
    steps: [
      { id: "src", label: "Module source", detail: "terragrunt/modules/s3-bucket (variables.tf, outputs.tf, versions.tf, main.tf).", kind: "input" },
      { id: "parse", label: "Extract metadata", detail: "Inputs (project, environment), outputs (bucket_id, bucket_arn), 4 resources, requirements.", kind: "process" },
      { id: "render", label: "Render formatter", detail: "markdown table / document, json, yaml, asciidoc…", kind: "process" },
      { id: "gate", label: "README out of date?", detail: "In CI, a diff means docs weren't regenerated.", kind: "decision" },
    ],
    failLabel: "Docs drift detected",
    remediation: ["Run terraform-docs locally", "Commit the updated README", "Or let the GitHub Action push it"],
    loopTo: "src",
    passLabel: "Docs in sync",
    variations: [
      {
        label: "Markdown table",
        command: "terraform-docs markdown table terragrunt/modules/s3-bucket",
        outcome: "pass",
        output: `## Inputs
| Name | Description | Type | Default | Required |
|------|-------------|------|---------|:--------:|
| environment | Deployment environment name (e.g. stage, prod). | string | n/a | yes |
| project | Project name used as a prefix for resource names. | string | "knight" | no |`,
        note: "Generated from the module's real variable descriptions.",
      },
      {
        label: "CI drift check",
        command: "terraform-docs markdown table --output-file README.md --output-check .",
        outcome: "fail",
        output: `README.md is out of date`,
        note: "--output-check exits non-zero instead of writing the file.",
      },
    ],
  },
  {
    slug: "pre-commit",
    title: "pre-commit Workflow",
    summary: "git commit → hooks on staged files → pass → commit / fail → fix.",
    steps: [
      { id: "commit", label: "git commit", detail: "Developer commits staged Terraform changes.", kind: "input" },
      { id: "fmt", label: "terraform_fmt → terraform_validate", detail: "Hooks from antonbabenko/pre-commit-terraform v1.80.0.", kind: "process" },
      { id: "sec", label: "tflint → tfsec", detail: "Lint and security hooks from the repo's .pre-commit-config.yaml.", kind: "process" },
      { id: "gate", label: "All hooks passed?", detail: "Any failure (or a file modified by a hook) aborts the commit.", kind: "decision" },
    ],
    failLabel: "Commit rejected",
    remediation: ["Review hook output (fmt may have fixed files)", "git add the fixes", "git commit again"],
    loopTo: "commit",
    passLabel: "Commit created → git push",
    variations: [
      {
        label: "Clean commit",
        command: "git commit -m 'feat: tag buckets'",
        outcome: "pass",
        output: `Terraform fmt.......................................Passed
Terraform validate..................................Passed
Terraform validate with tflint......................Passed
Terraform validate with tfsec.......................Passed`,
        note: "The four hooks actually configured in the repo.",
      },
      {
        label: "Unformatted file",
        command: "git commit -m 'wip'",
        outcome: "fail",
        output: `Terraform fmt.......................................Failed
- hook id: terraform_fmt
- files were modified by this hook
main.tf`,
        note: "fmt rewrites the file; re-stage and commit again.",
      },
    ],
  },
];

export const workflowBySlug = (slug: string) => WORKFLOWS.find((w) => w.slug === slug);
