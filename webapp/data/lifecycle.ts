/** Three-stage Terraform lifecycle used on the Lifecycle page. */

export interface LifecycleTool {
  id: string;
  name: string;
  purpose: string;
  position: string;
  command?: string;
  href?: string;
  inKnight: string;
}

export interface LifecycleStage {
  id: "design" | "plan" | "deploy";
  title: string;
  subtitle: string;
  color: string;
  artifact: string;
  tools: LifecycleTool[];
}

export const LIFECYCLE: LifecycleStage[] = [
  {
    id: "design",
    title: "Design",
    subtitle: "Author reusable, well-structured infrastructure code",
    color: "var(--color-design)",
    artifact: "*.tf · terragrunt.hcl · module README",
    tools: [
      { id: "terraform", name: "Terraform", purpose: "Declarative HCL describing the desired AWS resources.", position: "Source of truth for every later stage.", command: 'resource "aws_s3_bucket" "app_storage" { ... }', href: "/terraform", inKnight: "terraform/stage, terraform/prod – 4 S3 resources each" },
      { id: "modules", name: "Terraform modules", purpose: "Package resources behind inputs/outputs so every environment reuses the same logic.", position: "Design-time abstraction consumed by Terragrunt children.", command: 'source = "${get_terragrunt_dir()}/../modules//s3-bucket"', href: "/compare", inKnight: "terragrunt/modules/s3-bucket (no provider/backend – generated)" },
      { id: "terragrunt", name: "Terragrunt", purpose: "Keeps backend, provider and shared inputs DRY across environments.", position: "Wraps Terraform from design through deploy.", command: "include \"root\" { path = find_in_parent_folders() }", href: "/tools/terragrunt", inKnight: "terragrunt/terragrunt.hcl + stage/prod children" },
      { id: "terraform-docs", name: "terraform-docs", purpose: "Generates module documentation from variables and outputs.", position: "Runs whenever a module's interface changes.", command: "terraform-docs markdown table terragrunt/modules/s3-bucket", href: "/tools/terraform-docs", inKnight: "Documented in docs/01 and Installation_Guide/07" },
      { id: "tflint", name: "TFLint", purpose: "Lints for provider-specific errors and conventions while code is written.", position: "Last design-stage check before code enters validation.", command: "tflint --recursive", href: "/tools/tflint", inKnight: "pre-commit hook 'tflint'" },
    ],
  },
  {
    id: "plan",
    title: "Plan & Validate",
    subtitle: "Prove the change is correct, secure and compliant",
    color: "var(--color-plan)",
    artifact: "tfplan · tfplan.json · SARIF reports",
    tools: [
      { id: "fmt", name: "terraform fmt", purpose: "Canonical formatting so diffs show only real changes.", position: "First automated check.", command: "terraform fmt -check -recursive", href: "/terraform#cmd-fmt", inKnight: "CI step + pre-commit hook" },
      { id: "validate", name: "terraform validate", purpose: "Syntax and reference correctness.", position: "After init, before any scanner.", command: "terraform validate", href: "/terraform#cmd-validate", inKnight: "CI step + pre-commit hook" },
      { id: "plan", name: "terraform plan", purpose: "Computes the exact changes against real state.", position: "Produces the artifact reviewed by humans and policies.", command: "terraform plan -out=tfplan", href: "/terraform#cmd-plan", inKnight: "CI matrix [stage, prod]; terragrunt run-all plan" },
      { id: "checkov", name: "Checkov", purpose: "Policy-based security & compliance scan of code and plans.", position: "Security gate before approval.", command: "checkov -d terraform/", href: "/tools/checkov", inKnight: "Documented" },
      { id: "tfsec", name: "tfsec", purpose: "Fast Terraform security rules with inline ignores.", position: "Security gate – KNIGHT runs it on every commit.", command: "tfsec terraform/", href: "/tools/tfsec", inKnight: "pre-commit hook 'tfsec'" },
      { id: "terrascan", name: "Terrascan", purpose: "Rego-based compliance scanning.", position: "Security gate (alternative/complement to Checkov).", command: "terrascan scan -i terraform -t aws", href: "/tools/terrascan", inKnight: "Documented" },
      { id: "opa", name: "Open Policy Agent (OPA)", purpose: "Evaluates organization rules written in Rego.", position: "Runs on the JSON plan.", command: 'opa eval -d policy/ -i tfplan.json "data.terraform.deny"', href: "/tools/opa", inKnight: "Documented" },
      { id: "conftest", name: "Conftest", purpose: "Test-runner UX for OPA policies in CI.", position: "Final policy gate → deployment decision.", command: "conftest test tfplan.json -p policy/", href: "/tools/conftest", inKnight: "Documented" },
    ],
  },
  {
    id: "deploy",
    title: "Deploy",
    subtitle: "Apply the approved plan to the cloud",
    color: "var(--color-deploy)",
    artifact: "Cloud resources · remote state (S3 + DynamoDB lock)",
    tools: [
      { id: "apply", name: "terraform apply", purpose: "Executes the reviewed plan.", position: "Only after all gates and approvals.", command: "terraform apply tfplan", href: "/terraform#cmd-apply", inKnight: "CI on push (auto-approve)" },
      { id: "gha", name: "GitHub Actions", purpose: "Orchestrates every stage on push/PR with jobs, matrices and environments.", position: "The automation backbone.", command: "on: push / pull_request → jobs: bootstrap → terraform", href: "/github-actions", inKnight: "terraform-pipeline.yml, terragrunt-pipeline.yml" },
      { id: "ado", name: "Azure DevOps", purpose: "Alternative CI/CD platform (Pipelines + Environments with approvals).", position: "Same stages, different orchestrator.", command: "- task: TerraformTaskV4@4  (command: apply)", inKnight: "Not used – shown for comparison" },
      { id: "aws", name: "AWS", purpose: "Target cloud: S3 buckets plus S3/DynamoDB state backends.", position: "Where resources and state live.", command: "region = \"us-east-1\"", href: "/repository", inKnight: "Implemented – all KNIGHT resources" },
      { id: "azure", name: "Azure", purpose: "Second target cloud (Service Principal / OIDC auth, AKS, Defender for Cloud).", position: "Target in the reference Tools Workflow.", command: "provider \"azurerm\" { features {} }", inKnight: "Documented target – no Azure code in K_Test_2" },
    ],
  },
];
