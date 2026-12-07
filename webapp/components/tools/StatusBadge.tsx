import { CircleCheck, BookOpen, Compass } from "lucide-react";
import type { RepoStatus } from "@/data/repo";
import { STATUS_META } from "@/data/repo";
import { Badge } from "@/components/ui/Badge";

export function StatusBadge({ status }: { status: RepoStatus }) {
  const meta = STATUS_META[status];
  if (status === "implemented")
    return (
      <Badge tone="deploy">
        <CircleCheck className="size-3" /> {meta.label}
      </Badge>
    );
  if (status === "documented")
    return (
      <Badge tone="azure">
        <BookOpen className="size-3" /> {meta.label}
      </Badge>
    );
  return (
    <Badge>
      <Compass className="size-3" /> {meta.label}
    </Badge>
  );
}
