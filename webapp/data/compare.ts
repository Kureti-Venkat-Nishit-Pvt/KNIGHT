import { repoFiles, type RepoFilePath } from "./generated/repo-files";

export interface CompareDimension {
  id: string;
  title: string;
  terraform: string;
  terragrunt: string;
  edge: "terraform" | "terragrunt" | "tie";
  terraformRef?: RepoFilePath;
  terragruntRef?: RepoFilePath;
}

export const COMPARE: CompareDimension[] = [
  { id: "architecture", title: "Architecture", terraform: "One self-contained root module per environment directory (terraform/stage, terraform/prod).", terragrunt: "Root config + thin environment configs + one shared module (terragrunt/modules/s3-bucket).", edge: "terragrunt", terraformRef: "terraform/stage/main.tf", terragruntRef: "terragrunt/terragrunt.hcl" },
  { id: "configuration", title: "Configuration", terraform: "Each environment repeats terraform{}, provider{}, resources, variables and outputs (54-line main.tf ×2).", terragrunt: "Children contain only include + source + inputs (13 lines each).", edge: "terragrunt", terraformRef: "terraform/prod/main.tf", terragruntRef: "terragrunt/prod/terragrunt.hcl" },
  { id: "state", title: "State management", terraform: "Hand-written state key per env (stage/s3-bucket/terraform.tfstate) in separate buckets + lock tables.", terragrunt: "key = path_relative_to_include()/terraform.tfstate in one account-scoped bucket.", edge: "terragrunt", terraformRef: "terraform/stage/backend.tf", terragruntRef: "terragrunt/terragrunt.hcl" },
  { id: "dry", title: "DRY principles", terraform: "backend.tf, provider block and resources are copy-pasted per environment – drift risk.", terragrunt: "generate blocks create backend.tf/provider.tf; shared inputs defined once.", edge: "terragrunt", terraformRef: "terraform/prod/backend.tf", terragruntRef: "terragrunt/terragrunt.hcl" },
  { id: "modules", title: "Module management", terraform: "Modules supported natively (source + version); KNIGHT's raw Terraform inlines resources.", terragrunt: "terraform.source points each env at the module; versions can be pinned per env (ref=v1.2.0).", edge: "tie", terragruntRef: "terragrunt/stage/terragrunt.hcl" },
  { id: "multienv", title: "Multi-environment deployment", terraform: "CI matrix over directories: [stage, prod], one job per env.", terragrunt: "terragrunt run-all apply – all environments in one command, grouped by dependencies.", edge: "terragrunt", terraformRef: ".github/workflows/terraform-pipeline.yml", terragruntRef: ".github/workflows/terragrunt-pipeline.yml" },
  { id: "deps", title: "Dependencies", terraform: "Cross-stack wiring via terraform_remote_state data sources, ordered by hand in CI.", terragrunt: "dependency blocks with mock_outputs; run-all orders execution automatically.", edge: "terragrunt" },
  { id: "backend", title: "Backend configuration", terraform: "Backend can't use variables → literal values per env + a bootstrap script to create buckets/tables.", terragrunt: "remote_state auto-creates the S3 bucket (versioned, encrypted) and DynamoDB table on first run.", edge: "terragrunt", terraformRef: "scripts/bootstrap-terraform-backend.sh", terragruntRef: "terragrunt/terragrunt.hcl" },
  { id: "scale", title: "Scalability", terraform: "Fine for a few environments; duplication grows linearly with each env/module.", terragrunt: "Designed for many accounts/regions/envs; cost is a fixed root plus tiny children.", edge: "terragrunt" },
  { id: "enterprise", title: "Enterprise use cases", terraform: "Learning, PoCs, single-environment or small projects; simplest toolchain and widest ecosystem.", terragrunt: "Multi-account landing zones, many modules, strict standardization (see docs/03 scenario matrix).", edge: "tie" },
];

const lines = (p: RepoFilePath) => repoFiles[p].lines;

/**
 * Real line counts from the synced K_Test_2 snapshot, used by the DRY chart.
 * Raw Terraform per environment = backend + main + variables + outputs.
 * Terragrunt fixed cost = root terragrunt.hcl + the shared module; per environment = one child file.
 */
export const LOC = {
  tfPerEnv: lines("terraform/stage/backend.tf") + lines("terraform/stage/main.tf") + lines("terraform/stage/variables.tf") + lines("terraform/stage/outputs.tf"),
  tgFixed:
    lines("terragrunt/terragrunt.hcl") +
    lines("terragrunt/modules/s3-bucket/main.tf") +
    lines("terragrunt/modules/s3-bucket/variables.tf") +
    lines("terragrunt/modules/s3-bucket/outputs.tf") +
    lines("terragrunt/modules/s3-bucket/versions.tf"),
  tgPerEnv: lines("terragrunt/stage/terragrunt.hcl"),
};
