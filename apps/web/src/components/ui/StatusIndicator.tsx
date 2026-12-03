import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Clock, Info } from "lucide-react";

export type StatusTone = "success" | "warning" | "danger" | "neutral" | "ocean";

export interface StatusIndicatorProps {
  tone: StatusTone;
  label: string;
  detail?: string;
  action?: ReactNode;
  className?: string;
}

const TONE_STYLES: Record<StatusTone, { box: string; icon: ReactNode }> = {
  success: {
    box: "border-emerald-300 bg-emerald-50 text-emerald-950",
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />,
  },
  warning: {
    box: "border-[#D8CA3E] bg-lemon text-navy",
    icon: <Clock className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />,
  },
  danger: {
    box: "border-red-300 bg-red-50 text-red-950",
    icon: <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />,
  },
  neutral: {
    box: "border-glacier bg-ice text-navy",
    icon: <Info className="h-4 w-4 shrink-0 text-navy-ocean" aria-hidden="true" />,
  },
  ocean: {
    box: "border-glacier/35 bg-navy-ocean text-ice",
    icon: <Info className="h-4 w-4 shrink-0 text-glacier" aria-hidden="true" />,
  },
};

export function StatusIndicator({
  tone,
  label,
  detail,
  action,
  className = "",
}: StatusIndicatorProps) {
  const style = TONE_STYLES[tone];

  return (
    <div
      className={[
        "flex flex-wrap items-center justify-between gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs font-medium",
        style.box,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex min-w-0 items-start gap-2 sm:items-center">
        <span className="mt-0.5 sm:mt-0">{style.icon}</span>
        <span className="leading-snug">{label}</span>
        {detail && <span className="font-mono font-normal opacity-85">{detail}</span>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
