import type { DeadlineDisplayState, NoticeCategory } from "@noticelens/shared";
import { AlertCircle, Calendar, CheckCircle2, Clock, HelpCircle } from "lucide-react";
import { Badge, type BadgeTone } from "../ui";

const CATEGORY_META: Record<NoticeCategory, { label: string; tone: BadgeTone }> = {
  hackathon: { label: "Hackathon", tone: "glacier" },
  internship: { label: "Internship", tone: "navy" },
  workshop: { label: "Workshop", tone: "ice" },
  scholarship: { label: "Scholarship", tone: "ocean" },
  competition: { label: "Competition", tone: "glacier" },
  academic: { label: "Academic", tone: "ice" },
  event: { label: "Event", tone: "ice" },
  other: { label: "Notice", tone: "neutral" },
};

const DEADLINE_STATE_META: Record<
  DeadlineDisplayState,
  { label: string; tone: BadgeTone; icon: "clock" | "calendar" | "alert" | "help" | "check" }
> = {
  due_soon: { label: "Due soon", tone: "lemon", icon: "clock" },
  upcoming: { label: "Upcoming", tone: "glacier", icon: "calendar" },
  past: { label: "Past", tone: "danger", icon: "alert" },
  undated: { label: "Date unknown", tone: "ice", icon: "help" },
  completed: { label: "Completed", tone: "success", icon: "check" },
};

function renderStateIcon(kind: "clock" | "calendar" | "alert" | "help" | "check") {
  switch (kind) {
    case "clock":
      return <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />;
    case "calendar":
      return <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />;
    case "alert":
      return <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />;
    case "help":
      return <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />;
    case "check":
      return <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />;
  }
}

export function CategoryBadge({ category }: { category: NoticeCategory }) {
  const meta = CATEGORY_META[category];
  return (
    <Badge tone={meta.tone} size="sm">
      {meta.label}
    </Badge>
  );
}

export function DeadlineStateBadge({ state }: { state: DeadlineDisplayState }) {
  const meta = DEADLINE_STATE_META[state];
  return (
    <Badge tone={meta.tone} size="sm" icon={renderStateIcon(meta.icon)}>
      {meta.label}
    </Badge>
  );
}
