/**
 * Facts about the KNIGHT repository (branch K_Test_2), gathered by reading the
 * repository. Everything in this file describes what actually exists – items
 * that are only documented or planned are explicitly marked as such.
 */

export const REPO_META = {
  name: "KNIGHT",
  acronym: ["Kolappan", "Nishit", "Infrastructure", "GitHub", "Hybrid", "Terraform"],
  tagline: "Same AWS infrastructure, implemented twice – raw Terraform vs Terragrunt – with CI/CD and security gates.",
  owner: "Kureti-Venkat-Nishit-Pvt",
  sourceBranch: "K_Test_2",
  cloud: "AWS (us-east-1)",
  terraformVersionCi: "1.9.8",
  terraformVersionReadme: "v1.13+",
  terragruntVersionCi: "0.67.16",
  awsProvider: "hashicorp/aws ~> 5.0",
  requiredVersion: ">= 1.5.0",
};

export const REPO_STATS = [
  { label: "Environments", value: "2", detail: "stage · prod" },
  { label: "IaC implementations", value: "2", detail: "raw Terraform · Terragrunt" },
  { label: "GitHub Actions workflows", value: "2", detail: "terraform-pipeline · terragrunt-pipeline" },
  { label: "Pre-commit hooks", value: "4", detail: "fmt · validate · tflint · tfsec" },
  { label: "AWS resources per env", value: "4", detail: "bucket · versioning · SSE · public-access-block" },
  { label: "Markdown guides", value: "12", detail: "docs/ + docs/Installation_Guide/ + terragrunt/README.md" },
];

export interface DocRef {
  path: string;
  title: string;
  summary: string;
}

export const DOCS: DocRef[] = [
  { path: "README.md", title: "KNIGHT README", summary: "Project overview, architecture diagrams, Terraform vs Terragrunt, CI/CD flow, roadmap." },
  { path: "docs/01-KNIGHT_TF_Fundamentals_Guide.md", title: "Terraform Fundamentals Guide", summary: "Local quality-gate demo: fmt → init → validate → plan → apply → destroy, OPA, Conftest, Checkov, tfsec, Terrascan, TFLint, terraform-docs, pre-commit, and the reference Tools Workflow." },
  { path: "docs/02-KNIGHT_Terragrunt_Fundamentals_Guide.md", title: "Terragrunt Fundamentals Guide", summary: "Terragrunt architecture, folder structure, commands & variations, workflow comparison." },
  { path: "docs/03-KNIGHT_TF_Matrix_Summary.md", title: "Tools Comparison Matrix", summary: "Tool classification, recommended local execution order, Terraform vs Terragrunt feature matrix." },
  { path: "docs/04-KNIGHT_Tools_Installation_Overview.md", title: "Tools Installation Overview", summary: "Windows installation workflow for Terraform, Python, OPA, Checkov, tfsec, Terrascan, TFLint, terraform-docs." },
  { path: "docs/Installation_Guide/README.md", title: "Installation Guides index", summary: "Per-tool installation guides for OPA, Conftest, Checkov, Terrascan, tfsec, TFLint and terraform-docs." },
  { path: "terragrunt/README.md", title: "Terragrunt Module Architecture", summary: "Root/child configuration, demo execution (run --all), dependency management, pros & cons." },
];

/** Repository tree (K_Test_2), used by the Repository Explorer and dashboard. */
export interface TreeNode {
  name: string;
  path: string;
  kind: "dir" | "file";
  note?: string;
  children?: TreeNode[];
}

export const REPO_TREE: TreeNode[] = [
  {
    name: ".github/workflows",
    path: ".github/workflows",
    kind: "dir",
    children: [
      { name: "terraform-pipeline.yml", path: ".github/workflows/terraform-pipeline.yml", kind: "file", note: "bootstrap → matrix[stage, prod]" },
      { name: "terragrunt-pipeline.yml", path: ".github/workflows/terragrunt-pipeline.yml", kind: "file", note: "run-all plan → run-all apply" },
    ],
  },
  {
    name: "terraform",
    path: "terraform",
    kind: "dir",
    note: "raw Terraform (anti-pattern demo)",
    children: [
      {
        name: "stage",
        path: "terraform/stage",
        kind: "dir",
        children: ["backend.tf", "main.tf", "variables.tf", "outputs.tf"].map((f) => ({ name: f, path: `terraform/stage/${f}`, kind: "file" as const })),
      },
      {
        name: "prod",
        path: "terraform/prod",
        kind: "dir",
        children: ["backend.tf", "main.tf", "variables.tf", "outputs.tf"].map((f) => ({ name: f, path: `terraform/prod/${f}`, kind: "file" as const })),
      },
    ],
  },
  {
    name: "terragrunt",
    path: "terragrunt",
    kind: "dir",
    note: "DRY Terragrunt implementation",
    children: [
      { name: "terragrunt.hcl", path: "terragrunt/terragrunt.hcl", kind: "file", note: "root: remote_state + provider" },
      { name: "stage", path: "terragrunt/stage", kind: "dir", children: [{ name: "terragrunt.hcl", path: "terragrunt/stage/terragrunt.hcl", kind: "file" }] },
      { name: "prod", path: "terragrunt/prod", kind: "dir", children: [{ name: "terragrunt.hcl", path: "terragrunt/prod/terragrunt.hcl", kind: "file" }] },
      {
        name: "modules/s3-bucket",
        path: "terragrunt/modules/s3-bucket",
        kind: "dir",
        children: ["main.tf", "variables.tf", "outputs.tf", "versions.tf"].map((f) => ({ name: f, path: `terragrunt/modules/s3-bucket/${f}`, kind: "file" as const })),
      },
    ],
  },
  {
    name: "scripts",
    path: "scripts",
    kind: "dir",
    children: [
      { name: "bootstrap-terraform-backend.sh", path: "scripts/bootstrap-terraform-backend.sh", kind: "file", note: "idempotent S3 + DynamoDB bootstrap" },
      { name: "render-mermaid-diagrams.py", path: "scripts/render-mermaid-diagrams.py", kind: "file", note: "Pillow-based diagram renderer" },
      { name: "workflow_architecture.mmd", path: "scripts/workflow_architecture.mmd", kind: "file" },
      { name: "live_demo_runbook.mmd", path: "scripts/live_demo_runbook.mmd", kind: "file" },
    ],
  },
  { name: "docs", path: "docs", kind: "dir", note: "4 guides + 8 installation guides" },
  { name: ".pre-commit-config.yaml", path: ".pre-commit-config.yaml", kind: "file", note: "fmt · validate · tflint · tfsec" },
  { name: "README.md", path: "README.md", kind: "file" },
  { name: "webapp", path: "webapp", kind: "dir", note: "this application (UI branch only)" },
];

/** AWS resources declared by the repo (per environment). */
export const AWS_RESOURCES = [
  { type: "aws_s3_bucket", name: "app_storage", purpose: "Storage bucket; tagged Project / Environment / ManagedBy" },
  { type: "aws_s3_bucket_versioning", name: "app_storage", purpose: "Versioning = Enabled" },
  { type: "aws_s3_bucket_server_side_encryption_configuration", name: "app_storage", purpose: "SSE-S3 (AES256)" },
  { type: "aws_s3_bucket_public_access_block", name: "app_storage", purpose: "All four public-access blocks = true" },
];

export const BUCKET_NAMES = {
  terraform: { stage: "knight-raw-stage-storage", prod: "knight-raw-prod-storage" },
  terragrunt: { stage: "knight-stage-storage", prod: "knight-prod-storage" },
};

export const STATE_BACKENDS = {
  terraform: [
    { env: "stage", bucket: "knight-tfstate-stage-manual", key: "stage/s3-bucket/terraform.tfstate", lock: "knight-tf-locks-stage" },
    { env: "prod", bucket: "knight-tfstate-prod-manual", key: "prod/s3-bucket/terraform.tfstate", lock: "knight-tf-locks-prod" },
  ],
  terragrunt: [
    { env: "stage", bucket: "knight-tfstate-<account-id>", key: "stage/terraform.tfstate", lock: "knight-terragrunt-locks" },
    { env: "prod", bucket: "knight-tfstate-<account-id>", key: "prod/terraform.tfstate", lock: "knight-terragrunt-locks" },
  ],
};

/** Implementation status of each tool in the repository. */
export type RepoStatus = "implemented" | "documented" | "reference";

export const STATUS_META: Record<RepoStatus, { label: string; description: string }> = {
  implemented: { label: "Implemented", description: "Configured in the repository's pre-commit hooks or GitHub Actions workflows." },
  documented: { label: "Documented", description: "Covered by the repository's guides (commands, installation, sample output), not wired into CI." },
  reference: { label: "Reference architecture", description: "Appears in the repository's target 'Tools Workflow' diagram only – shown here as a demonstration." },
};

/**
 * Observations made while reading K_Test_2. Presented on the GitHub Actions
 * page as improvement opportunities. Factual, not judgemental.
 */
export const REVIEW_NOTES = [
  {
    severity: "high" as const,
    title: "Long-lived AWS keys in CI",
    detail: "Both workflows authenticate with AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY repository secrets. GitHub OIDC is already listed on the README roadmap – it removes static keys entirely.",
    file: ".github/workflows/terraform-pipeline.yml",
  },
  {
    severity: "high" as const,
    title: "Apply runs on push without an approval gate",
    detail: "terraform apply -auto-approve and terragrunt run-all apply execute on every push to K_Test_2. A GitHub Environment with required reviewers would add a human gate before production.",
    file: ".github/workflows/terraform-pipeline.yml",
  },
  {
    severity: "medium" as const,
    title: "Security scanners run locally only",
    detail: "tfsec runs through pre-commit, but no scanner runs in GitHub Actions. Pre-commit can be skipped with --no-verify, so CI should repeat the security gate.",
    file: ".pre-commit-config.yaml",
  },
  {
    severity: "medium" as const,
    title: "README lists more hooks than are configured",
    detail: "The README says each commit runs Checkov, Terrascan and terraform-docs, but .pre-commit-config.yaml (pre-commit-terraform v1.80.0) configures only terraform_fmt, terraform_validate, tflint and tfsec.",
    file: ".pre-commit-config.yaml",
  },
  {
    severity: "low" as const,
    title: "Terraform version drift",
    detail: "The README badge says Terraform v1.13+, both workflows pin 1.9.8, and the code requires >= 1.5.0.",
    file: ".github/workflows/terragrunt-pipeline.yml",
  },
  {
    severity: "low" as const,
    title: "Stale branch references in comments",
    detail: "Workflow comments say 'Triggers ONLY on K_Test_1' / 'pushes to K_Test_1', while the triggers target K_Test_2.",
    file: ".github/workflows/terragrunt-pipeline.yml",
  },
  {
    severity: "low" as const,
    title: "Terragrunt command syntax differs between CI and docs",
    detail: "CI uses `run-all plan` (Terragrunt 0.67.16); terragrunt/README.md uses the newer `run --all plan` syntax. Both are shown in this app with the version they belong to.",
    file: "terragrunt/README.md",
  },
];
