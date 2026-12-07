import { repoFiles } from "./generated/repo-files";

export interface WorkflowExample {
  id: string;
  title: string;
  source: "repo" | "demo";
  path?: string;
  summary: string;
  yaml: string;
  highlights: { label: string; lines: number[]; text: string }[];
  jobs: { id: string; label: string; needs?: string[]; when?: "push" | "pr" | "always" | "schedule" | "approval"; matrix?: string[] }[];
}

/** Finds 1-based line numbers containing a needle, for annotation highlights. */
function linesOf(yaml: string, ...needles: string[]): number[] {
  const out: number[] = [];
  yaml.split("\n").forEach((l, i) => {
    if (needles.some((n) => l.includes(n))) out.push(i + 1);
  });
  return out;
}

const tfRepo = repoFiles[".github/workflows/terraform-pipeline.yml"].content;
const tgRepo = repoFiles[".github/workflows/terragrunt-pipeline.yml"].content;

const hardened = `name: Terraform DevSecOps (hardened)

on:
  pull_request:
    branches: [K_Test_2]
    paths: ["terraform/**", ".github/workflows/**"]
  push:
    branches: [K_Test_2]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: terraform-\${{ github.ref }}
  cancel-in-progress: false

jobs:
  security-scan:
    name: Secret & IaC security
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write   # upload SARIF to code scanning
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}
      - uses: terraform-linters/setup-tflint@v4
      - run: tflint --init && tflint --recursive
      - uses: bridgecrewio/checkov-action@v12
        with:
          directory: terraform/
          output_format: cli,sarif
          output_file_path: console,checkov.sarif
      - uses: github/codeql-action/upload-sarif@v3
        if: always()
        with:
          sarif_file: checkov.sarif

  plan:
    name: Plan (\${{ matrix.environment }})
    needs: security-scan
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write          # OIDC – no long-lived AWS keys
    strategy:
      fail-fast: false
      matrix:
        environment: [stage, prod]
    defaults:
      run:
        working-directory: terraform/\${{ matrix.environment }}
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: \${{ vars.AWS_PLAN_ROLE_ARN }}
          aws-region: us-east-1
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.9.8
      - run: terraform fmt -check -recursive
      - run: terraform init -input=false
      - run: terraform validate
      - run: terraform plan -input=false -out=tfplan
      - run: terraform show -json tfplan > tfplan.json
      - name: Policy gate (Conftest)
        run: |
          docker run --rm -v "$PWD:/project" -v "$GITHUB_WORKSPACE/policy:/policy" \\
            openpolicyagent/conftest test tfplan.json -p /policy
      - uses: actions/upload-artifact@v4
        with:
          name: tfplan-\${{ matrix.environment }}
          path: terraform/\${{ matrix.environment }}/tfplan
          retention-days: 5

  apply:
    name: Apply (\${{ matrix.environment }})
    needs: plan
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    environment: \${{ matrix.environment }}   # prod requires reviewers
    permissions:
      contents: read
      id-token: write
    strategy:
      max-parallel: 1
      matrix:
        environment: [stage, prod]
    defaults:
      run:
        working-directory: terraform/\${{ matrix.environment }}
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: \${{ vars.AWS_APPLY_ROLE_ARN }}
          aws-region: us-east-1
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.9.8
      - uses: actions/download-artifact@v4
        with:
          name: tfplan-\${{ matrix.environment }}
          path: terraform/\${{ matrix.environment }}
      - run: terraform init -input=false
      - run: terraform apply -input=false tfplan
`;

const azure = `name: Terraform on Azure (OIDC)

on:
  pull_request:
    branches: [K_Test_2]
  push:
    branches: [K_Test_2]

permissions:
  contents: read
  id-token: write

env:
  ARM_CLIENT_ID: \${{ vars.AZURE_CLIENT_ID }}
  ARM_TENANT_ID: \${{ vars.AZURE_TENANT_ID }}
  ARM_SUBSCRIPTION_ID: \${{ vars.AZURE_SUBSCRIPTION_ID }}
  ARM_USE_OIDC: "true"

jobs:
  terraform:
    runs-on: ubuntu-latest
    environment: \${{ github.event_name == 'push' && 'azure-prod' || 'azure-plan' }}
    defaults:
      run:
        working-directory: azure/
    steps:
      - uses: actions/checkout@v4
      - uses: azure/login@v2
        with:
          client-id: \${{ vars.AZURE_CLIENT_ID }}
          tenant-id: \${{ vars.AZURE_TENANT_ID }}
          subscription-id: \${{ vars.AZURE_SUBSCRIPTION_ID }}
      - uses: hashicorp/setup-terraform@v3
      - run: terraform init -input=false
      - run: terraform plan -input=false -out=tfplan
      - run: terraform apply -input=false tfplan
        if: github.event_name == 'push'
`;

const drift = `name: Nightly drift & posture

on:
  schedule:
    - cron: "0 2 * * *"      # 02:00 UTC daily
  workflow_dispatch:

permissions:
  contents: read
  id-token: write
  issues: write

jobs:
  drift:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        environment: [stage, prod]
    defaults:
      run:
        working-directory: terraform/\${{ matrix.environment }}
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: \${{ vars.AWS_READONLY_ROLE_ARN }}
          aws-region: us-east-1
      - uses: hashicorp/setup-terraform@v3
      - run: terraform init -input=false
      - id: plan
        run: terraform plan -detailed-exitcode -input=false
        continue-on-error: true
      - if: steps.plan.outcome == 'failure'
        run: gh issue create --title "Drift detected in \${{ matrix.environment }}" --body "See run \${{ github.run_id }}"
        env:
          GH_TOKEN: \${{ github.token }}

  prowler:
    runs-on: ubuntu-latest
    steps:
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: \${{ vars.AWS_READONLY_ROLE_ARN }}
          aws-region: us-east-1
      - run: pip install prowler
      - run: prowler aws --services s3 iam --output-formats html
      - uses: actions/upload-artifact@v4
        with:
          name: prowler-report
          path: output/
`;

export const WORKFLOW_EXAMPLES: WorkflowExample[] = [
  {
    id: "tf-repo",
    title: "terraform-pipeline.yml",
    source: "repo",
    path: ".github/workflows/terraform-pipeline.yml",
    summary: "KNIGHT's raw-Terraform pipeline: bootstrap the hardcoded backends, then fmt → init → validate → plan per environment; apply on push.",
    yaml: tfRepo,
    highlights: [
      { label: "Triggers", lines: linesOf(tfRepo, "on:", "push:", "pull_request:", "branches:"), text: "Runs on pushes and pull requests targeting K_Test_2." },
      { label: "Secrets", lines: linesOf(tfRepo, "secrets.AWS"), text: "Static AWS keys from repository secrets – candidates for OIDC." },
      { label: "Matrix", lines: linesOf(tfRepo, "matrix", "environment: [stage, prod]", "fail-fast"), text: "One job per environment directory, in parallel." },
      { label: "Apply gate", lines: linesOf(tfRepo, "github.event_name == 'push'", "terraform apply"), text: "Apply only on push, never on PRs – but without a reviewer gate." },
      { label: "Init fallback", lines: linesOf(tfRepo, "continue-on-error", "-reconfigure", "steps.init.outcome"), text: "If init fails, retry with -reconfigure." },
    ],
    jobs: [
      { id: "bootstrap", label: "Bootstrap State Backend", when: "always" },
      { id: "terraform", label: "Terraform (env)", needs: ["bootstrap"], when: "always", matrix: ["stage", "prod"] },
    ],
  },
  {
    id: "tg-repo",
    title: "terragrunt-pipeline.yml",
    source: "repo",
    path: ".github/workflows/terragrunt-pipeline.yml",
    summary: "KNIGHT's Terragrunt pipeline: one run-all plan for every environment, then run-all apply on push. No bootstrap job needed.",
    yaml: tgRepo,
    highlights: [
      { label: "Versions", lines: linesOf(tgRepo, "tf_version:", "tg_version:", "working_dir:"), text: "Terraform 1.9.8, Terragrunt 0.67.16, working dir terragrunt/." },
      { label: "Official action", lines: linesOf(tgRepo, "gruntwork-io/terragrunt-action@v2"), text: "Gruntwork's action installs both binaries." },
      { label: "run-all", lines: linesOf(tgRepo, 'tg_command: "run-all'), text: "A single command plans/applies stage and prod." },
      { label: "Apply gate", lines: linesOf(tgRepo, "needs: plan", "if: github.event_name == 'push'"), text: "apply needs plan and runs on push only." },
    ],
    jobs: [
      { id: "plan", label: "Terragrunt run-all plan", when: "always" },
      { id: "apply", label: "Terragrunt run-all apply", needs: ["plan"], when: "push" },
    ],
  },
  {
    id: "hardened",
    title: "Hardened DevSecOps pipeline",
    source: "demo",
    summary: "Demonstration: OIDC instead of keys, Gitleaks + TFLint + Checkov with SARIF, Conftest on the JSON plan, plan artifacts, and an environment approval before apply.",
    yaml: hardened,
    highlights: [
      { label: "Least privilege", lines: linesOf(hardened, "permissions:", "contents: read", "security-events: write", "id-token: write"), text: "Workflow default is read-only; jobs opt in to exactly what they need." },
      { label: "OIDC", lines: linesOf(hardened, "configure-aws-credentials", "role-to-assume"), text: "Short-lived credentials from an IAM role trust policy scoped to this repo/branch." },
      { label: "Security scans", lines: linesOf(hardened, "gitleaks-action", "tflint", "checkov-action", "upload-sarif"), text: "Secret, lint and IaC scans; results land in the Security tab." },
      { label: "Policy gate", lines: linesOf(hardened, "conftest", "show -json"), text: "Organization policy on the exact plan." },
      { label: "Artifacts", lines: linesOf(hardened, "upload-artifact", "download-artifact", "retention-days"), text: "Apply uses the reviewed plan file, not a fresh plan." },
      { label: "Approval", lines: linesOf(hardened, "environment: ${{ matrix.environment }}", "max-parallel"), text: "Protected environment → required reviewers before prod apply." },
    ],
    jobs: [
      { id: "security-scan", label: "Secret & IaC security", when: "always" },
      { id: "plan", label: "Plan (env)", needs: ["security-scan"], when: "always", matrix: ["stage", "prod"] },
      { id: "apply", label: "Apply (env)", needs: ["plan"], when: "approval", matrix: ["stage", "prod"] },
    ],
  },
  {
    id: "azure",
    title: "Azure OIDC deployment",
    source: "demo",
    summary: "Demonstration: the same lifecycle against Azure using a federated credential (no client secret) – the docs list Azure as a target cloud.",
    yaml: azure,
    highlights: [
      { label: "Federated identity", lines: linesOf(azure, "ARM_USE_OIDC", "azure/login", "client-id"), text: "Entra ID app with a federated credential for this repo." },
      { label: "Variables, not secrets", lines: linesOf(azure, "vars.AZURE"), text: "IDs aren't secret – store them as repository variables." },
      { label: "Environments", lines: linesOf(azure, "environment:"), text: "Different environment (and approval rules) for plan vs apply." },
    ],
    jobs: [{ id: "terraform", label: "terraform plan / apply", when: "always" }],
  },
  {
    id: "drift",
    title: "Scheduled drift & posture",
    source: "demo",
    summary: "Demonstration: nightly terraform plan -detailed-exitcode to detect drift (a README roadmap item) plus a Prowler posture report.",
    yaml: drift,
    highlights: [
      { label: "Schedule", lines: linesOf(drift, "schedule:", "cron:"), text: "Runs nightly and on demand." },
      { label: "Drift detection", lines: linesOf(drift, "-detailed-exitcode", "steps.plan.outcome"), text: "Exit code 2 = changes present = drift." },
      { label: "Posture", lines: linesOf(drift, "prowler"), text: "Prowler audits the live account." },
    ],
    jobs: [
      { id: "drift", label: "Drift (env)", when: "schedule", matrix: ["stage", "prod"] },
      { id: "prowler", label: "Prowler posture", when: "schedule" },
    ],
  },
];

export const GHA_CONCEPTS = [
  { id: "structure", title: "Workflow structure", body: "A workflow (.github/workflows/*.yml) has triggers (on), default permissions, env, and jobs. Jobs run on fresh runners, in parallel unless linked with needs." },
  { id: "jobs", title: "Jobs and steps", body: "Each job is a list of steps – either uses: (an action) or run: (shell). KNIGHT's terraform job uses a matrix to fan out over [stage, prod]." },
  { id: "triggers", title: "Triggers", body: "push and pull_request on K_Test_2 in KNIGHT. Add paths filters to skip runs for doc-only changes, schedule for drift checks, workflow_dispatch for manual runs." },
  { id: "protection", title: "Branch protection", body: "Require PRs, required status checks (plan, security-scan), up-to-date branches and code-owner review on K_Test_2 so nothing reaches apply without passing gates." },
  { id: "secrets", title: "Secrets and variables", body: "Secrets are encrypted and masked in logs (KNIGHT: AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY). Non-sensitive config such as role ARNs or tenant IDs belongs in variables (vars.*)." },
  { id: "oidc", title: "OIDC authentication", body: "With permissions: id-token: write, GitHub issues a signed token that AWS/Azure exchange for short-lived credentials. No stored keys; the trust policy can restrict repo, branch and environment." },
  { id: "planapply", title: "Terraform plan and apply", body: "Plan on PRs, apply on merge. Save the plan as an artifact and apply that exact file so what was reviewed is what runs." },
  { id: "scanning", title: "Security scanning", body: "Gitleaks, Checkov, tfsec, Trivy and Kubescape can all emit SARIF; upload-sarif shows findings inline on the PR and in the Security tab." },
  { id: "approval", title: "Approval gates", body: "GitHub Environments with required reviewers, wait timers and branch restrictions pause the apply job until approved." },
  { id: "artifacts", title: "Artifact generation", body: "upload-artifact stores plans, SARIF and HTML reports (e.g. Prowler) with a retention period. Treat plan files as sensitive." },
];
