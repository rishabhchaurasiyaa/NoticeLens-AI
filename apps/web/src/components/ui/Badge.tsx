import type { ReactNode } from "react";

export type BadgeTone =
  | "navy"
  | "ocean"
  | "glacier"
  | "ice"
  | "lemon"
  | "success"
  | "danger"
  | "neutral";

export interface BadgeProps {
  tone?: BadgeTone;
  size?: "sm" | "md";
  icon?: ReactNode;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  navy: "border-navy-ocean bg-navy text-ice",
  ocean: "border-glacier/40 bg-navy-ocean text-glacier",
  glacier: "border-glacier bg-glacier text-navy",
  ice: "border-glacier bg-ice text-navy-ocean",
  lemon: "border-[#D8CA3E] bg-lemon text-navy font-semibold",
  success: "border-emerald-300 bg-emerald-50 text-emerald-900",
  danger: "border-red-300 bg-red-50 text-red-900",
  neutral: "border-glacier/70 bg-ice text-navy",
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  navy: "bg-glacier",
  ocean: "bg-glacier",
  glacier: "bg-navy",
  ice: "bg-navy-ocean",
  lemon: "bg-navy",
  success: "bg-emerald-600",
  danger: "bg-red-600",
  neutral: "bg-navy-ocean",
};

export function Badge({
  tone = "ice",
  size = "sm",
  icon,
  dot = false,
  className = "",
  children,
}: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-xs",
        TONE_CLASSES[tone],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {dot && (
        <span
          className={["h-1.5 w-1.5 shrink-0 rounded-full", DOT_CLASSES[tone]].join(" ")}
          aria-hidden="true"
        />
      )}
      {icon && <span className="inline-flex shrink-0 items-center">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
