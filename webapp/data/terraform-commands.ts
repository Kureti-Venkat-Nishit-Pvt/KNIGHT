/**
 * Terraform command reference. Variations for fmt/init/validate/plan/apply/destroy
 * come from docs/01-KNIGHT_TF_Fundamentals_Guide.md; the remaining commands are
 * documented here as demonstration content. Example outputs are simulated
 * against the repository's real terraform/stage configuration.
 */

export type CommandCategory = "Lifecycle" | "Quality" | "Inspection" | "State" | "Advanced";

export interface TerraformCommand {
  id: string;
  name: string;
  category: CommandCategory;
  summary: string;
  description: string;
  syntax: string;
  example: string;
  output: string;
  when: string;
  useCase: string;
  related: string[];
  security?: string;
  variations: { purpose: string; command: string }[];
  source: "docs" | "demo";
  /** Where the command appears in the repository's automation. */
  usedIn?: string;
}

export const TERRAFORM_COMMANDS: TerraformCommand[] = [
  {
    id: "init",
    name: "terraform init",
    category: "Lifecycle",
    summary: "Initialize working directory",
    description: "Initializes the working directory: configures the backend, downloads providers and modules, and writes the dependency lock file.",
    syntax: "terraform init [options]",
    example: "terraform init -input=false",
    output: `Initializing the backend...

Successfully configured the backend "s3"! Terraform will automatically
use this backend unless the backend configuration changes.

Initializing provider plugins...
- Finding hashicorp/aws versions matching "~> 5.0"...
- Installing hashicorp/aws v5.100.0...
- Installed hashicorp/aws v5.100.0 (signed by HashiCorp)

Terraform has created a lock file .terraform.lock.hcl to record the provider
selections it made above.

Terraform has been successfully initialized!`,
    when: "First command in any new or freshly cloned working directory, and after changing providers, modules or backend configuration.",
    useCase: "In KNIGHT's Terraform pipeline, init connects each environment to its hardcoded S3 backend (knight-tfstate-<env>-manual) after the bootstrap job has created it.",
    related: ["validate", "providers", "workspace"],
    security: "Commit .terraform.lock.hcl so CI installs the exact provider checksums you reviewed (KNIGHT's .gitignore currently excludes it). Never put backend credentials in backend blocks – use environment variables or OIDC.",
    variations: [
      { purpose: "Initialize Terraform", command: "terraform init" },
      { purpose: "Upgrade providers", command: "terraform init -upgrade" },
      { purpose: "Reconfigure backend", command: "terraform init -reconfigure" },
      { purpose: "Disable backend initialization", command: "terraform init -backend=false" },
    ],
    source: "docs",
    usedIn: "terraform-pipeline.yml → 'Terraform Init' (with -reconfigure fallback)",
  },
  {
    id: "fmt",
    name: "terraform fmt",
    category: "Quality",
    summary: "Format configuration files",
    description: "Rewrites Terraform configuration files to the canonical HashiCorp style: indentation, alignment of '=' and spacing.",
    syntax: "terraform fmt [options] [target...]",
    example: "terraform fmt -check -recursive",
    output: `main.tf
variables.tf`,
    when: "Before validation, planning or committing code. In CI use -check so the job fails instead of silently rewriting files.",
    useCase: "KNIGHT runs it twice: locally via the terraform_fmt pre-commit hook, and in CI as 'Terraform Format Check' (terraform fmt -check -recursive).",
    related: ["validate", "plan"],
    variations: [
      { purpose: "Format current directory", command: "terraform fmt" },
      { purpose: "Format recursively", command: "terraform fmt -recursive" },
      { purpose: "Check formatting only", command: "terraform fmt -check" },
      { purpose: "Show formatting differences", command: "terraform fmt -diff" },
    ],
    source: "docs",
    usedIn: "pre-commit terraform_fmt · terraform-pipeline.yml → 'Terraform Format Check'",
  },
  {
    id: "validate",
    name: "terraform validate",
    category: "Quality",
    summary: "Validate configuration",
    description: "Checks that the configuration is syntactically valid and internally consistent (references, argument types, required attributes) without contacting remote services.",
    syntax: "terraform validate [options]",
    example: "terraform validate",
    output: `Success! The configuration is valid.`,
    when: "After init and before plan. Cheap enough to run on every commit.",
    useCase: "Catches typos such as referencing aws_s3_bucket.app_storge before anything touches AWS.",
    related: ["fmt", "init", "plan"],
    variations: [
      { purpose: "Validate configuration", command: "terraform validate" },
      { purpose: "Validate and output JSON", command: "terraform validate -json" },
      { purpose: "Format then validate", command: "terraform fmt && terraform validate" },
    ],
    source: "docs",
    usedIn: "pre-commit terraform_validate · terraform-pipeline.yml → 'Terraform Validate'",
  },
  {
    id: "plan",
    name: "terraform plan",
    category: "Lifecycle",
    summary: "Preview infrastructure changes",
    description: "Compares configuration with state and real infrastructure, then shows the actions Terraform would take – without changing anything.",
    syntax: "terraform plan [options]",
    example: "terraform plan -input=false -out=tfplan",
    output: `Terraform used the selected providers to generate the following execution
plan. Resource actions are indicated with the following symbols:
  + create

Terraform will perform the following actions:

  # aws_s3_bucket.app_storage will be created
  + resource "aws_s3_bucket" "app_storage" {
      + bucket        = "knight-raw-stage-storage"
      + force_destroy = false
      + tags          = {
          + "Environment" = "stage"
          + "ManagedBy"   = "terraform"
          + "Project"     = "knight"
        }
    }

  # aws_s3_bucket_public_access_block.app_storage will be created
  # aws_s3_bucket_server_side_encryption_configuration.app_storage will be created
  # aws_s3_bucket_versioning.app_storage will be created

Plan: 4 to add, 0 to change, 0 to destroy.

Changes to Outputs:
  + bucket_arn = (known after apply)
  + bucket_id  = (known after apply)`,
    when: "Before every apply, and on every pull request so reviewers see the infrastructure diff.",
    useCase: "KNIGHT's pipeline runs plan for stage and prod in parallel (matrix) on both pull requests and pushes.",
    related: ["apply", "show", "graph"],
    security: "Plan output and saved plan files can contain sensitive values. Treat tfplan as a secret artifact; restrict artifact retention.",
    variations: [
      { purpose: "Generate execution plan", command: "terraform plan" },
      { purpose: "Save execution plan", command: "terraform plan -out=tfplan" },
      { purpose: "Use variable file", command: "terraform plan -var-file=dev.tfvars" },
      { purpose: "Target a specific resource", command: "terraform plan -target=aws_s3_bucket.app_storage" },
      { purpose: "Refresh state before planning", command: "terraform plan -refresh=true" },
    ],
    source: "docs",
    usedIn: "terraform-pipeline.yml → 'Terraform Plan'",
  },
  {
    id: "apply",
    name: "terraform apply",
    category: "Lifecycle",
    summary: "Deploy infrastructure",
    description: "Executes a plan: creates, updates or deletes real resources and records the result in state.",
    syntax: "terraform apply [options] [plan-file]",
    example: "terraform apply -auto-approve -input=false",
    output: `aws_s3_bucket.app_storage: Creating...
aws_s3_bucket.app_storage: Creation complete after 2s [id=knight-raw-stage-storage]
aws_s3_bucket_versioning.app_storage: Creating...
aws_s3_bucket_public_access_block.app_storage: Creating...
aws_s3_bucket_server_side_encryption_configuration.app_storage: Creating...
aws_s3_bucket_public_access_block.app_storage: Creation complete after 1s
aws_s3_bucket_server_side_encryption_configuration.app_storage: Creation complete after 1s
aws_s3_bucket_versioning.app_storage: Creation complete after 2s

Apply complete! Resources: 4 added, 0 changed, 0 destroyed.

Outputs:

bucket_arn = "arn:aws:s3:::knight-raw-stage-storage"
bucket_id = "knight-raw-stage-storage"`,
    when: "After the plan has been reviewed and approved. Prefer applying a saved plan file so what runs is exactly what was reviewed.",
    useCase: "In KNIGHT, apply runs only on direct pushes to K_Test_2 – never on pull requests (if: github.event_name == 'push').",
    related: ["plan", "destroy", "output"],
    security: "-auto-approve removes the human checkpoint. In CI pair it with a protected GitHub Environment (required reviewers) and least-privilege, short-lived credentials.",
    variations: [
      { purpose: "Apply configuration", command: "terraform apply" },
      { purpose: "Apply without confirmation", command: "terraform apply -auto-approve" },
      { purpose: "Apply saved execution plan", command: "terraform apply tfplan" },
      { purpose: "Apply using variable file", command: "terraform apply -var-file=dev.tfvars" },
      { purpose: "Target a specific resource", command: "terraform apply -target=aws_s3_bucket.app_storage" },
    ],
    source: "docs",
    usedIn: "terraform-pipeline.yml → 'Terraform Apply' (push only)",
  },
  {
    id: "destroy",
    name: "terraform destroy",
    category: "Lifecycle",
    summary: "Destroy managed infrastructure",
    description: "Deletes every resource tracked in the current state (or a targeted subset).",
    syntax: "terraform destroy [options]",
    example: "terraform destroy",
    output: `aws_s3_bucket_versioning.app_storage: Destroying... [id=knight-raw-stage-storage]
aws_s3_bucket_public_access_block.app_storage: Destroying... [id=knight-raw-stage-storage]
aws_s3_bucket_server_side_encryption_configuration.app_storage: Destroying... [id=knight-raw-stage-storage]
aws_s3_bucket_public_access_block.app_storage: Destruction complete after 1s
aws_s3_bucket_server_side_encryption_configuration.app_storage: Destruction complete after 1s
aws_s3_bucket_versioning.app_storage: Destruction complete after 1s
aws_s3_bucket.app_storage: Destroying... [id=knight-raw-stage-storage]
aws_s3_bucket.app_storage: Destruction complete after 1s

Destroy complete! Resources: 4 destroyed.`,
    when: "Tearing down demo, test or ephemeral environments to stop cost.",
    useCase: "The KNIGHT live-demo runbook ends with a destroy scene (terraform destroy matrix + terragrunt run-all destroy) to avoid lingering AWS cost.",
    related: ["plan", "state", "apply"],
    security: "Protect production with prevent_destroy lifecycle rules and restrict who can run destroy in CI.",
    variations: [
      { purpose: "Destroy infrastructure", command: "terraform destroy" },
      { purpose: "Destroy without confirmation", command: "terraform destroy -auto-approve" },
      { purpose: "Destroy using variable file", command: "terraform destroy -var-file=dev.tfvars" },
      { purpose: "Destroy a specific resource", command: "terraform destroy -target=aws_s3_bucket.app_storage" },
      { purpose: "Refresh state before destroy", command: "terraform destroy -refresh=true" },
    ],
    source: "docs",
  },
  {
    id: "show",
    name: "terraform show",
    category: "Inspection",
    summary: "Display current state",
    description: "Prints a human-readable view of the current state or of a saved plan file. With -json it produces machine-readable output used by policy tools.",
    syntax: "terraform show [options] [file]",
    example: "terraform show -json tfplan > tfplan.json",
    output: `# aws_s3_bucket.app_storage:
resource "aws_s3_bucket" "app_storage" {
    arn           = "arn:aws:s3:::knight-raw-stage-storage"
    bucket        = "knight-raw-stage-storage"
    force_destroy = false
    id            = "knight-raw-stage-storage"
    region        = "us-east-1"
    tags          = {
        "Environment" = "stage"
        "ManagedBy"   = "terraform"
        "Project"     = "knight"
    }
}`,
    when: "Inspecting what Terraform manages, or converting a saved plan to JSON for Conftest/OPA.",
    useCase: "terraform show -json tfplan is the input for the OPA/Conftest policy gate on the Pipeline page.",
    related: ["state", "output", "plan"],
    security: "State and JSON plans may include secrets in plain text. Don't paste them into tickets or logs.",
    variations: [
      { purpose: "Show current state", command: "terraform show" },
      { purpose: "Show a saved plan", command: "terraform show tfplan" },
      { purpose: "Plan as JSON (for policy tools)", command: "terraform show -json tfplan" },
      { purpose: "Disable color for logs", command: "terraform show -no-color" },
    ],
    source: "demo",
  },
  {
    id: "output",
    name: "terraform output",
    category: "Inspection",
    summary: "Display output values",
    description: "Reads output values from the state file of the root module.",
    syntax: "terraform output [options] [NAME]",
    example: "terraform output",
    output: `bucket_arn = "arn:aws:s3:::knight-raw-stage-storage"
bucket_id = "knight-raw-stage-storage"`,
    when: "Passing values to scripts, other pipelines or humans after an apply.",
    useCase: "KNIGHT declares bucket_id and bucket_arn outputs in every environment (terraform/<env>/outputs.tf).",
    related: ["show", "apply"],
    security: "Mark outputs that carry secrets with sensitive = true; -json and -raw still reveal them, so control who can read state.",
    variations: [
      { purpose: "All outputs", command: "terraform output" },
      { purpose: "Single output, raw string", command: "terraform output -raw bucket_id" },
      { purpose: "JSON for scripting", command: "terraform output -json" },
    ],
    source: "demo",
  },
  {
    id: "state",
    name: "terraform state",
    category: "State",
    summary: "Manage Terraform state",
    description: "Advanced state management: list, inspect, move, remove and pull/push state entries.",
    syntax: "terraform state <subcommand> [options] [args]",
    example: "terraform state list",
    output: `aws_s3_bucket.app_storage
aws_s3_bucket_public_access_block.app_storage
aws_s3_bucket_server_side_encryption_configuration.app_storage
aws_s3_bucket_versioning.app_storage`,
    when: "Refactoring (renaming resources, moving into modules), recovering from drift, or removing resources from management without destroying them.",
    useCase: "Migrating the raw-Terraform stage bucket into the shared s3-bucket module would use terraform state mv (or a moved block).",
    related: ["show", "import"],
    security: "KNIGHT's S3 backends set encrypt = true and use DynamoDB locking – keep both; state contains resource attributes in plain text.",
    variations: [
      { purpose: "List resources", command: "terraform state list" },
      { purpose: "Show one resource", command: "terraform state show aws_s3_bucket.app_storage" },
      { purpose: "Rename / move address", command: "terraform state mv aws_s3_bucket.app_storage module.s3.aws_s3_bucket.app_storage" },
      { purpose: "Stop managing (no delete)", command: "terraform state rm aws_s3_bucket.app_storage" },
      { purpose: "Download remote state", command: "terraform state pull > backup.tfstate" },
    ],
    source: "demo",
  },
  {
    id: "import",
    name: "terraform import",
    category: "State",
    summary: "Import existing resources",
    description: "Brings an existing, manually created resource under Terraform management by writing it to state. Terraform 1.5+ also supports declarative import blocks.",
    syntax: "terraform import [options] ADDRESS ID",
    example: "terraform import aws_s3_bucket.app_storage knight-raw-stage-storage",
    output: `aws_s3_bucket.app_storage: Importing from ID "knight-raw-stage-storage"...
aws_s3_bucket.app_storage: Import prepared!
  Prepared aws_s3_bucket for import
aws_s3_bucket.app_storage: Refreshing state... [id=knight-raw-stage-storage]

Import successful!

The resources that were imported are shown above. These resources are now in
your Terraform state and will henceforth be managed by Terraform.`,
    when: "Adopting infrastructure that was created by hand or by another tool.",
    useCase: "KNIGHT's bootstrap script creates state buckets with the AWS CLI; importing them would let Terraform manage the backend too.",
    related: ["state", "plan"],
    variations: [
      { purpose: "CLI import", command: "terraform import aws_s3_bucket.app_storage knight-raw-stage-storage" },
      { purpose: "Declarative (TF ≥ 1.5)", command: 'import { to = aws_s3_bucket.app_storage  id = "knight-raw-stage-storage" }' },
      { purpose: "Generate config for imports", command: "terraform plan -generate-config-out=generated.tf" },
    ],
    source: "demo",
  },
  {
    id: "providers",
    name: "terraform providers",
    category: "Inspection",
    summary: "Display providers",
    description: "Shows the provider requirements of the configuration and modules, and which providers are recorded in state.",
    syntax: "terraform providers [subcommand]",
    example: "terraform providers",
    output: `Providers required by configuration:
.
└── provider[registry.terraform.io/hashicorp/aws] ~> 5.0

Providers required by state:

    provider[registry.terraform.io/hashicorp/aws]`,
    when: "Auditing provider versions, or preparing lock files for multiple platforms.",
    useCase: "Confirms that both KNIGHT environments pin hashicorp/aws ~> 5.0.",
    related: ["init"],
    security: "Use 'terraform providers lock' for every platform your CI uses so checksums are verified.",
    variations: [
      { purpose: "Show provider tree", command: "terraform providers" },
      { purpose: "Lock for several platforms", command: "terraform providers lock -platform=linux_amd64 -platform=windows_amd64" },
      { purpose: "Provider schemas as JSON", command: "terraform providers schema -json" },
      { purpose: "Mirror providers offline", command: "terraform providers mirror ./mirror" },
    ],
    source: "demo",
  },
  {
    id: "graph",
    name: "terraform graph",
    category: "Inspection",
    summary: "Generate dependency graph",
    description: "Outputs the resource dependency graph in DOT format, which can be rendered with Graphviz.",
    syntax: "terraform graph [options]",
    example: "terraform graph | dot -Tsvg > graph.svg",
    output: `digraph G {
  rankdir = "RL";
  node [shape = rect, fontname = "sans-serif"];
  "aws_s3_bucket.app_storage" [label="aws_s3_bucket.app_storage"];
  "aws_s3_bucket_public_access_block.app_storage" -> "aws_s3_bucket.app_storage";
  "aws_s3_bucket_server_side_encryption_configuration.app_storage" -> "aws_s3_bucket.app_storage";
  "aws_s3_bucket_versioning.app_storage" -> "aws_s3_bucket.app_storage";
}`,
    when: "Understanding why resources are created in a particular order, or documenting architecture.",
    useCase: "Shows that versioning, SSE and the public-access-block all depend on the KNIGHT bucket (via aws_s3_bucket.app_storage.id).",
    related: ["plan", "show"],
    variations: [
      { purpose: "DOT graph", command: "terraform graph" },
      { purpose: "Render SVG", command: "terraform graph | dot -Tsvg > graph.svg" },
      { purpose: "Graph of a plan", command: "terraform graph -type=plan" },
    ],
    source: "demo",
  },
  {
    id: "workspace",
    name: "terraform workspace",
    category: "Advanced",
    summary: "Manage workspaces",
    description: "Workspaces let a single configuration hold several independent state files.",
    syntax: "terraform workspace <list|new|select|show|delete> [NAME]",
    example: "terraform workspace list",
    output: `* default`,
    when: "Short-lived parallel copies of the same configuration. For long-lived environments, KNIGHT (and most teams) use separate directories or Terragrunt instead.",
    useCase: "KNIGHT deliberately uses per-environment directories (terraform/stage, terraform/prod) rather than workspaces, which makes the duplication Terragrunt removes visible.",
    related: ["init", "state"],
    variations: [
      { purpose: "List workspaces", command: "terraform workspace list" },
      { purpose: "Create workspace", command: "terraform workspace new feature-x" },
      { purpose: "Switch workspace", command: "terraform workspace select default" },
      { purpose: "Current workspace", command: "terraform workspace show" },
      { purpose: "Delete workspace", command: "terraform workspace delete feature-x" },
    ],
    source: "demo",
  },
  {
    id: "console",
    name: "terraform console",
    category: "Advanced",
    summary: "Interactive expression evaluation",
    description: "Opens an interactive REPL to evaluate Terraform expressions and functions against the current configuration and state.",
    syntax: "terraform console [options]",
    example: 'echo \'"${var.project}-raw-${var.environment}-storage"\' | terraform console',
    output: `"knight-raw-stage-storage"`,
    when: "Testing interpolation, functions (cidrsubnet, format, lookup…) and variable values before writing them into code.",
    useCase: "Confirms how the KNIGHT bucket name is built from var.project and var.environment.",
    related: ["output", "show"],
    variations: [
      { purpose: "Open REPL", command: "terraform console" },
      { purpose: "Evaluate from stdin", command: "echo 'upper(var.project)' | terraform console" },
      { purpose: "With a variable file", command: "terraform console -var-file=dev.tfvars" },
    ],
    source: "demo",
  },
  {
    id: "replace",
    name: "terraform taint / -replace",
    category: "Advanced",
    summary: "Manage resource replacement",
    description: "Forces a resource to be destroyed and re-created on the next apply. 'terraform taint' is deprecated; 'plan/apply -replace=ADDRESS' is the recommended form.",
    syntax: "terraform apply -replace=ADDRESS",
    example: "terraform plan -replace=aws_s3_bucket_versioning.app_storage",
    output: `Terraform will perform the following actions:

  # aws_s3_bucket_versioning.app_storage will be replaced, as requested
-/+ resource "aws_s3_bucket_versioning" "app_storage" {
      ~ id     = "knight-raw-stage-storage" -> (known after apply)
        # (1 unchanged attribute hidden)
    }

Plan: 1 to add, 0 to change, 1 to destroy.`,
    when: "A resource is degraded or misconfigured in a way Terraform can't detect, and you want it rebuilt.",
    useCase: "Rebuilding a single KNIGHT resource without touching the bucket that holds data.",
    related: ["plan", "apply", "state"],
    security: "Replacing stateful resources (like an S3 bucket) can destroy data. Always review the -/+ lines in the plan.",
    variations: [
      { purpose: "Recommended: plan replacement", command: "terraform plan -replace=aws_s3_bucket_versioning.app_storage" },
      { purpose: "Apply replacement", command: "terraform apply -replace=aws_s3_bucket_versioning.app_storage" },
      { purpose: "Legacy (deprecated) taint", command: "terraform taint aws_s3_bucket_versioning.app_storage" },
      { purpose: "Undo a taint", command: "terraform untaint aws_s3_bucket_versioning.app_storage" },
    ],
    source: "demo",
  },
];

export const COMMAND_CATEGORIES: CommandCategory[] = ["Lifecycle", "Quality", "Inspection", "State", "Advanced"];
