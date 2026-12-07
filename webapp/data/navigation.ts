export type NavIcon =
  | "dashboard"
  | "terminal"
  | "lifecycle"
  | "tools"
  | "workflows"
  | "pipeline"
  | "compare"
  | "github"
  | "repo";

export interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: NavIcon;
  description: string;
  accent: string;
}

export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", short: "Overview", icon: "dashboard", description: "Platform overview, toolchain inventory and repository status.", accent: "var(--color-plan)" },
  { href: "/terraform", label: "Terraform Fundamentals", short: "Commands", icon: "terminal", description: "15 Terraform commands with a stateful terminal simulator.", accent: "var(--color-terraform)" },
  { href: "/lifecycle", label: "Terraform Lifecycle", short: "Lifecycle", icon: "lifecycle", description: "Design → Plan & Validate → Deploy, animated.", accent: "var(--color-design)" },
  { href: "/tools", label: "DevSecOps Tools", short: "Tools", icon: "tools", description: "14 tools, each with its own interactive demonstration.", accent: "var(--color-security)" },
  { href: "/workflows", label: "Tool Workflows", short: "Workflows", icon: "workflows", description: "Per-tool workflow diagrams with command variations.", accent: "var(--color-plan)" },
  { href: "/pipeline", label: "DevSecOps Pipeline", short: "Pipeline", icon: "pipeline", description: "End-to-end pipeline with gates, failures and remediation.", accent: "var(--color-deploy)" },
  { href: "/compare", label: "Terraform vs Terragrunt", short: "Compare", icon: "compare", description: "Side-by-side using the repository's real code.", accent: "var(--color-terragrunt)" },
  { href: "/github-actions", label: "GitHub Actions", short: "Actions", icon: "github", description: "The repo's workflows plus hardened demonstration examples.", accent: "var(--color-azure)" },
  { href: "/repository", label: "Repository Explorer", short: "Repo", icon: "repo", description: "Browse the real KNIGHT files that power this app.", accent: "var(--color-aws)" },
];
