import type { ReactNode } from "react";

export interface SectionHeaderProps {
  title: string;
  description?: string;
  badge?: ReactNode;
  action?: ReactNode;
  headingId?: string;
  surface?: "dark" | "light";
  className?: string;
}

export function SectionHeader({
  title,
  description,
  badge,
  action,
  headingId,
  surface = "dark",
  className = "",
}: SectionHeaderProps) {
  const isDark = surface === "dark";

  return (
    <div
      className={["flex flex-wrap items-start justify-between gap-3", className]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2
            id={headingId}
            className={[
              "text-base font-semibold tracking-tight sm:text-lg",
              isDark ? "text-pure-white" : "text-navy",
            ].join(" ")}
          >
            {title}
          </h2>
          {badge}
        </div>
        {description && (
          <p className={["text-sm", isDark ? "text-muted-ice" : "text-navy-ocean"].join(" ")}>
            {description}
          </p>
        )}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}
