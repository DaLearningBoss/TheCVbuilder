import { AlertTriangle } from "lucide-react";
import type { ContentWarning } from "@/hooks/use-content-warnings";

interface ContentWarningBadgeProps {
  warnings: ContentWarning[];
}

export function ContentWarningBadge({ warnings }: ContentWarningBadgeProps) {
  if (warnings.length === 0) return null;

  return (
    <div className="mt-1 ml-4 flex flex-wrap gap-1">
      {warnings.map((w, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800"
        >
          <AlertTriangle className="h-3 w-3" />
          {w.message}
        </span>
      ))}
    </div>
  );
}
