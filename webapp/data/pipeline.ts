/**
 * End-to-end DevSecOps pipeline (target design). Each stage records whether
 * it is mandatory, optional or environment-specific, and whether KNIGHT
 * (K_Test_2) runs it today – locally, in CI, or not yet.
 */

export type Requirement = "mandatory" | "optional" | "environment";
export type KnightCoverage = "ci" | "local" | "ci+local" | "none";

export interface PipelineStage {
  id: string;
  label: string;
  phase: "Source" | "Code security" | "IaC quality" | "IaC security" | "Plan & policy" | "Runtime security" | "Release";
  toolSlug?: string;
  requirement: Requirement;
  /** extra condition for environment-specific stages */
  condition?: "containers" | "kubernetes" | "prod";
  gate: boolean;
  knight: KnightCoverage;
  knightNote: string;
  description: string;
  command: string;
  config?: { title: string; lang: "yaml" | "hcl" | "rego" | "bash"; code: string };
  success: string;
  failure?: string;
  failureHandling?: string;
  remediation?: string[];
}

export const PIPELINE: PipelineStage[] = [
  {
    id: "developer",
    label: "Developer",
    phase: "Source",
    requirement: "mandatory",
    gate: false,
    knight: "local",
    knightNote: "pre-commit hooks run fmt, validate, tflint, tfsec before each commit.",
    description: "Writes Terraform, runs local quality gates through pre-commit, and opens a pull request.",
    command: "pre-commit run --all-files && git push origin feature/tag-buckets",
    success: `Terraform fmt.......................................Passed
Terraform validate..................................Passed
Terraform validate with tflint......................Passed
Terraform validate with tfsec.......................Passed`,
  },
  {
    id: "github",
    label: "GitHub Repository",
    phase: "Source",
    requirement: "mandatory",
    gate: false,
    knight: "ci",
    knightNote: "Push / pull_request on K_Test_2 trigger both workflows.",
    description: "Pull request opened against the protected branch triggers the workflow. Branch protection requires all status checks to pass.",
    command: "on: { pull_request: { branches: [K_Test_2] }, push: { branches: [K_Test_2] } }",
    success: `Workflow "Terraform Pipeline" triggered by pull_request (#42)
Workflow "Terragrunt Pipeline" triggered by pull_request (#42)`,
  },
  {
    id: "gitleaks",
    label: "Gitleaks",
    phase: "Code security",
    toolSlug: "gitleaks",
    requirement: "mandatory",
    gate: true,
    knight: "none",
    knightNote: "Reference architecture only.",
    description: "Secret scanning of the pull request's commits. A leaked credential stops everything.",
    command: "gitleaks detect --source . --redact --report-format sarif --report-path gitleaks.sarif",
    config: { title: ".gitleaks.toml (demo)", lang: "bash", code: `[extend]\nuseDefault = true\n\n[allowlist]\ndescription = "Test fixtures"\npaths = ['''tests/fixtures/.*''']` },
    success: "INF 6 commits scanned.\nINF no leaks found",
    failure: "Finding: access_key = \"REDACTED\"\nRuleID: aws-access-token\nFile: terraform/stage/provider.tf:3\nWRN leaks found: 1",
    failureHandling: "Pipeline stops immediately. Security is notified; the PR cannot merge.",
    remediation: ["Revoke and rotate the key in AWS IAM", "Purge from history (git filter-repo)", "Use secrets / OIDC instead", "Push the fix – pipeline re-runs"],
  },
  {
    id: "codeql",
    label: "CodeQL",
    phase: "Code security",
    toolSlug: "codeql",
    requirement: "mandatory",
    gate: true,
    knight: "none",
    knightNote: "Reference architecture only.",
    description: "SAST over scripts and GitHub Actions workflows (CodeQL does not analyze HCL).",
    command: "github/codeql-action/analyze@v3  (languages: actions, python)",
    success: "Analysis complete: 0 alerts",
    failure: "actions/code-injection/critical  .github/workflows/pr-comment.yml:18",
    failureHandling: "Alert appears on the PR; branch protection blocks merge on error-level alerts.",
    remediation: ["Pass untrusted values through env: instead of inline ${{ }}", "Push fix"],
  },
  {
    id: "fmt",
    label: "Terraform Format",
    phase: "IaC quality",
    requirement: "mandatory",
    gate: true,
    knight: "ci+local",
    knightNote: "terraform-pipeline.yml 'Terraform Format Check' + terraform_fmt hook.",
    description: "Fails if any .tf file isn't canonically formatted.",
    command: "terraform fmt -check -recursive",
    success: "(no output – all files formatted)",
    failure: "main.tf\nError: Process completed with exit code 3.",
    failureHandling: "Job fails fast; later steps in the job are skipped.",
    remediation: ["terraform fmt -recursive", "Commit the formatting change"],
  },
  {
    id: "validate",
    label: "Terraform Validate",
    phase: "IaC quality",
    requirement: "mandatory",
    gate: true,
    knight: "ci+local",
    knightNote: "terraform-pipeline.yml 'Terraform Validate' + terraform_validate hook.",
    description: "Syntax and internal consistency after terraform init.",
    command: "terraform init -input=false && terraform validate",
    success: "Success! The configuration is valid.",
    failure: 'Error: Reference to undeclared resource\n  on outputs.tf line 3: aws_s3_bucket.app_storge.id',
    failureHandling: "Job fails; no plan is produced.",
    remediation: ["Fix the reference / argument", "Re-run validate locally"],
  },
  {
    id: "tflint",
    label: "TFLint",
    phase: "IaC quality",
    toolSlug: "tflint",
    requirement: "mandatory",
    gate: true,
    knight: "local",
    knightNote: "tflint pre-commit hook (not in CI).",
    description: "Provider-aware linting and team conventions.",
    command: "tflint --init && tflint --recursive --format compact",
    config: { title: ".tflint.hcl (demo)", lang: "hcl", code: `plugin "aws" {\n  enabled = true\n  version = "0.36.0"\n  source  = "github.com/terraform-linters/tflint-ruleset-aws"\n}\n\nrule "terraform_naming_convention" {\n  enabled = true\n}` },
    success: "(no issues)",
    failure: 'Error - "t2.superxl" is an invalid value as instance_type (aws_instance_invalid_type)',
    failureHandling: "Job fails; developer fixes before security scans run.",
    remediation: ["Correct the value", "tflint --fix where supported"],
  },
  {
    id: "iac-sec",
    label: "Checkov / tfsec / Terrascan",
    phase: "IaC security",
    toolSlug: "checkov",
    requirement: "mandatory",
    gate: true,
    knight: "local",
    knightNote: "tfsec runs as a pre-commit hook; Checkov and Terrascan are documented only.",
    description: "At least one IaC scanner is mandatory. Running several adds coverage at the cost of triage overlap.",
    command: "tfsec terraform/ && checkov -d terraform/ --framework terraform -o sarif",
    success: "tfsec: No problems detected! (2 ignored)\ncheckov: Passed checks: 7, Failed checks: 0, Skipped checks: 5",
    failure: 'Check: CKV2_AWS_6: "Ensure that S3 bucket has a Public Access block"\n\tFAILED for resource: aws_s3_bucket.app_storage',
    failureHandling: "SARIF uploaded to code scanning; job fails and blocks the PR.",
    remediation: ["Add aws_s3_bucket_public_access_block (as KNIGHT does)", "Or document an accepted risk with an inline skip + reason"],
  },
  {
    id: "plan",
    label: "Terraform Plan",
    phase: "Plan & policy",
    requirement: "mandatory",
    gate: false,
    knight: "ci",
    knightNote: "Matrix [stage, prod] in terraform-pipeline.yml; run-all plan in terragrunt-pipeline.yml.",
    description: "Generates the execution plan and saves it as an artifact for policy checks and apply.",
    command: "terraform plan -input=false -out=tfplan && terraform show -json tfplan > tfplan.json",
    success: "Plan: 4 to add, 0 to change, 0 to destroy.\nSaved the plan to: tfplan",
    failure: "Error: error configuring S3 Backend: no valid credential sources found",
    failureHandling: "Job fails; check credentials/OIDC role and backend bootstrap.",
    remediation: ["Verify OIDC role trust policy", "Run backend bootstrap"],
  },
  {
    id: "policy",
    label: "OPA / Conftest",
    phase: "Plan & policy",
    toolSlug: "conftest",
    requirement: "optional",
    gate: true,
    knight: "none",
    knightNote: "Documented (docs/01, Installation_Guide/01–02) but not wired into CI.",
    description: "Organization policy on the JSON plan: required tags, allowed regions, cost guardrails. Strongly recommended for production.",
    command: "conftest test tfplan.json -p policy/ -o github",
    config: {
      title: "policy/tags.rego (demo)",
      lang: "rego",
      code: `package main\n\nrequired := {"Project", "Environment", "ManagedBy"}\n\ndeny contains msg if {\n  rc := input.resource_changes[_]\n  rc.type == "aws_s3_bucket"\n  missing := required - {k | rc.change.after.tags[k]}\n  count(missing) > 0\n  msg := sprintf("%s: missing tags %v", [rc.address, missing])\n}`,
    },
    success: "3 tests, 3 passed, 0 warnings, 0 failures, 0 exceptions",
    failure: "FAIL - tfplan.json - main - aws_s3_bucket.app_storage: missing tags {\"Owner\"}",
    failureHandling: "Deployment decision = NO. Apply job never starts.",
    remediation: ["Add the tag in Terraform", "Or raise a reviewed policy exception PR"],
  },
  {
    id: "trivy",
    label: "Trivy",
    phase: "Runtime security",
    toolSlug: "trivy",
    requirement: "environment",
    condition: "containers",
    gate: true,
    knight: "none",
    knightNote: "Reference architecture only (no container images in K_Test_2).",
    description: "Runs when the change builds container images (and optionally as a filesystem/IaC scan).",
    command: "trivy image --severity HIGH,CRITICAL --exit-code 1 --ignore-unfixed $IMAGE",
    success: "Total: 0 (HIGH: 0, CRITICAL: 0)",
    failure: "Total: 1 (CRITICAL: 1)\n│ xz-utils │ CVE-2024-3094 │ CRITICAL │",
    failureHandling: "Image is not pushed to the registry; pipeline stops.",
    remediation: ["Bump base image", "Rebuild and re-scan"],
  },
  {
    id: "prowler",
    label: "Prowler",
    phase: "Runtime security",
    toolSlug: "prowler",
    requirement: "optional",
    gate: false,
    knight: "none",
    knightNote: "Reference architecture only.",
    description: "Posture check of the target account. Usually informational before apply and scheduled after it.",
    command: "prowler aws --services s3 iam --severity critical high",
    success: "Overview: 100% (12) Pass · 0 Fail",
    failure: "FAIL iam_root_mfa_enabled  <account>",
    failureHandling: "Non-blocking: findings are reported and ticketed.",
    remediation: ["Fix via Terraform (not console)", "Re-run scheduled scan"],
  },
  {
    id: "kubescape",
    label: "Kubescape",
    phase: "Runtime security",
    toolSlug: "kubescape",
    requirement: "environment",
    condition: "kubernetes",
    gate: true,
    knight: "none",
    knightNote: "Not applicable to K_Test_2 (no Kubernetes).",
    description: "Only where Kubernetes is involved (AKS/EKS manifests or Helm charts in the change).",
    command: "kubescape scan framework nsa k8s/ --compliance-threshold 80",
    success: "Compliance score: 95.65% → PASS",
    failure: "Compliance score: 71.43% (threshold 80%) → FAIL",
    failureHandling: "Manifests are not deployed.",
    remediation: ["Add securityContext + resource limits", "Re-scan"],
  },
  {
    id: "approval",
    label: "Approval",
    phase: "Release",
    requirement: "environment",
    condition: "prod",
    gate: true,
    knight: "none",
    knightNote: "Not configured – apply runs automatically on push.",
    description: "GitHub Environment 'production' with required reviewers. The reviewer reads the plan and security results before approving.",
    command: "environment: production   # required reviewers configured in repo settings",
    success: "Deployment to production approved by @platform-lead",
    failure: "Deployment to production rejected by @platform-lead: \"plan replaces bucket\"",
    failureHandling: "Apply job is cancelled; nothing changes in the cloud.",
    remediation: ["Address reviewer comment", "Push update → new plan → new approval request"],
  },
  {
    id: "apply",
    label: "Terraform Apply",
    phase: "Release",
    requirement: "mandatory",
    gate: false,
    knight: "ci",
    knightNote: "terraform apply -auto-approve / terragrunt run-all apply on push to K_Test_2.",
    description: "Applies the exact saved plan that was reviewed and policy-checked.",
    command: "terraform apply -input=false tfplan",
    success: "Apply complete! Resources: 4 added, 0 changed, 0 destroyed.",
    failure: "Error: creating S3 Bucket (knight-raw-stage-storage): BucketAlreadyExists",
    failureHandling: "Partial applies are recorded in state; re-run after fixing.",
    remediation: ["Choose a globally unique bucket name", "Re-plan and apply"],
  },
  {
    id: "cloud",
    label: "AWS / Azure Infrastructure",
    phase: "Release",
    requirement: "mandatory",
    gate: false,
    knight: "ci",
    knightNote: "KNIGHT deploys to AWS (S3). Azure appears in the docs as a target, not in K_Test_2 code.",
    description: "Resources live in the target cloud; state is stored remotely with locking.",
    command: "aws s3api head-bucket --bucket knight-raw-stage-storage",
    success: "knight-raw-stage-storage · versioned · AES256 · public access blocked",
  },
];

export interface Scenario {
  id: string;
  label: string;
  description: string;
  failAt?: string;
}

export const SCENARIOS: Scenario[] = [
  { id: "happy", label: "All checks pass", description: "Clean change flows to deployment." },
  { id: "secret", label: "Leaked secret", description: "An AWS key was committed in provider.tf.", failAt: "gitleaks" },
  { id: "misconfig", label: "Insecure bucket", description: "Public access block removed from the bucket.", failAt: "iac-sec" },
  { id: "policy", label: "Policy deny", description: "Bucket missing the organization's required 'Owner' tag.", failAt: "policy" },
  { id: "cve", label: "Critical CVE", description: "Container base image has a critical vulnerability.", failAt: "trivy" },
  { id: "rejected", label: "Approval rejected", description: "Reviewer rejects the production plan.", failAt: "approval" },
];

export const REQUIREMENT_META: Record<Requirement, { label: string; description: string }> = {
  mandatory: { label: "Mandatory", description: "Runs on every pipeline execution." },
  optional: { label: "Optional", description: "Recommended; teams enable it as maturity grows." },
  environment: { label: "Environment-specific", description: "Runs only when its condition applies (containers, Kubernetes, production)." },
};
