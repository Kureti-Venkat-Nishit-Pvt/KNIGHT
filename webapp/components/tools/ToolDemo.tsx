"use client";

import { CheckovDemo } from "./demos/CheckovDemo";
import { CodeQLDemo } from "./demos/CodeQLDemo";
import { ConftestDemo } from "./demos/ConftestDemo";
import { GitleaksDemo } from "./demos/GitleaksDemo";
import { KubescapeDemo } from "./demos/KubescapeDemo";
import { OPADemo } from "./demos/OPADemo";
import { PreCommitDemo } from "./demos/PreCommitDemo";
import { ProwlerDemo } from "./demos/ProwlerDemo";
import { TerraformDocsDemo } from "./demos/TerraformDocsDemo";
import { TerragruntDemo } from "./demos/TerragruntDemo";
import { TerrascanDemo } from "./demos/TerrascanDemo";
import { TfsecDemo } from "./demos/TfsecDemo";
import { TFLintDemo } from "./demos/TFLintDemo";
import { TrivyDemo } from "./demos/TrivyDemo";

const DEMOS: Record<string, () => React.JSX.Element> = {
  gitleaks: GitleaksDemo,
  codeql: CodeQLDemo,
  checkov: CheckovDemo,
  tfsec: TfsecDemo,
  terrascan: TerrascanDemo,
  tflint: TFLintDemo,
  opa: OPADemo,
  conftest: ConftestDemo,
  trivy: TrivyDemo,
  prowler: ProwlerDemo,
  kubescape: KubescapeDemo,
  "terraform-docs": TerraformDocsDemo,
  "pre-commit": PreCommitDemo,
  terragrunt: TerragruntDemo,
};

export function ToolDemo({ slug }: { slug: string }) {
  const Demo = DEMOS[slug];
  return Demo ? <Demo /> : null;
}
