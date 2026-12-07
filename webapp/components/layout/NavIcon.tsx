import { BookOpen, FolderTree, GitCompareArrows, Infinity as InfinityIcon, LayoutDashboard, ShieldCheck, SquareTerminal, Workflow, GitMerge } from "lucide-react";
import type { NavIcon as NavIconName } from "@/data/navigation";
import { GitHubIcon } from "@/components/ui/BrandIcons";

export function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  switch (name) {
    case "dashboard":
      return <LayoutDashboard className={className} />;
    case "terminal":
      return <SquareTerminal className={className} />;
    case "lifecycle":
      return <InfinityIcon className={className} />;
    case "tools":
      return <ShieldCheck className={className} />;
    case "workflows":
      return <Workflow className={className} />;
    case "pipeline":
      return <GitMerge className={className} />;
    case "compare":
      return <GitCompareArrows className={className} />;
    case "github":
      return <GitHubIcon className={className} />;
    case "repo":
      return <FolderTree className={className} />;
    default:
      return <BookOpen className={className} />;
  }
}
