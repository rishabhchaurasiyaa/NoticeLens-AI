import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={[
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-glacier bg-ice px-6 py-10 text-center",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-glacier bg-navy text-glacier">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="mt-4 text-sm font-semibold text-navy">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-navy-ocean">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
