import type { ApiConfig } from "@noticelens/shared";
import {
  ArrowLeft,
  Bookmark,
  CalendarClock,
  Compass,
  FileText,
  UploadCloud,
  UserRound,
} from "lucide-react";
import type { SampleNoticeItem } from "../data";
import { CategoryBadge } from "../components/dashboard/CategoryAndDeadlineBadges";
import type { AppRouteId } from "../components/layout/AppShell";
import { Badge, Button, Card, EmptyState } from "../components/ui";

export type PlaceholderRouteId = Exclude<AppRouteId, "dashboard" | "discover" | "diagnostics">;

export interface PlaceholderSectionPageProps {
  route: PlaceholderRouteId;
  apiConfig?: ApiConfig;
  savedCount: number;
  selectedNotice?: SampleNoticeItem;
  selectedNoticeId?: string | null;
  onReturnDashboard: () => void;
  onReturnDiscover?: () => void;
}

const SECTION_COPY: Record<
  PlaceholderRouteId,
  {
    title: string;
    phase: string;
    description: string;
  }
> = {
  notice_detail: {
    title: "Notice Details Preview",
    phase: "Planned for Phase 1.3B",
    description:
      "Full side-by-side notice detail view, source evidence snippets, inline field verification, and grounded Q&A will be enabled here in Phase 1.3B.",
  },
  upload: {
    title: "Upload & Analyze Notice",
    phase: "Planned for Phase 2",
    description:
      "Drag-and-drop PDF, PNG, and JPEG uploads validated against backend limits and analyzed by Google Gemini into schema-checked facts.",
  },
  saved: {
    title: "Saved Opportunities",
    phase: "Planned for Phase 4",
    description:
      "Persistent saved opportunities and action checklists across sessions. Use Dashboard or Discover bookmark controls to preview local demo saving.",
  },
  deadlines: {
    title: "Deadline Tracker",
    phase: "Planned for Phase 4",
    description:
      "Full Upcoming, Due soon, Past, and Date unknown grouping across all saved and uploaded notices without timezone drift.",
  },
  profile: {
    title: "Student Profile & Preferences",
    phase: "Planned for P1",
    description:
      "Optional course/major, study year, and interest settings for transparent, explainable opportunity matching. Currently running in Demo Guest mode.",
  },
};

function renderIcon(route: PlaceholderRouteId) {
  switch (route) {
    case "notice_detail":
      return <FileText className="h-5 w-5" aria-hidden="true" />;
    case "upload":
      return <UploadCloud className="h-5 w-5" aria-hidden="true" />;
    case "saved":
      return <Bookmark className="h-5 w-5" aria-hidden="true" />;
    case "deadlines":
      return <CalendarClock className="h-5 w-5" aria-hidden="true" />;
    case "profile":
      return <UserRound className="h-5 w-5" aria-hidden="true" />;
  }
}

export function PlaceholderSectionPage({
  route,
  apiConfig,
  savedCount,
  selectedNotice,
  selectedNoticeId,
  onReturnDashboard,
  onReturnDiscover,
}: PlaceholderSectionPageProps) {
  const copy = SECTION_COPY[route];
  const resolvedTitle =
    route === "notice_detail" && selectedNotice ? selectedNotice.extracted.title : copy.title;

  return (
    <div className="space-y-6">
      <Card tone="light">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Badge tone="glacier">{copy.phase}</Badge>
          <Badge tone="navy">
            {route === "notice_detail" ? "Phase 1.3A Detail Handoff" : "Shell Preview"}
          </Badge>
        </div>

        <EmptyState
          icon={renderIcon(route)}
          title={resolvedTitle}
          description={copy.description}
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              {route === "notice_detail" && onReturnDiscover && (
                <Button
                  variant="primary"
                  leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
                  onClick={onReturnDiscover}
                >
                  Back to Discover
                </Button>
              )}
              <Button
                variant={route === "notice_detail" ? "outline" : "primary"}
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                onClick={onReturnDashboard}
              >
                Back to Dashboard
              </Button>
            </div>
          }
        />

        {route === "notice_detail" && (selectedNotice || selectedNoticeId) && (
          <div className="mt-5 rounded-lg border border-glacier bg-ice p-4 text-xs text-navy-ocean">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-navy">Selected notice ID:</span>
              <code className="rounded bg-pure-white px-2 py-0.5 font-mono font-semibold text-navy">
                {selectedNotice?.noticeId ?? selectedNoticeId}
              </code>
              {selectedNotice && <CategoryBadge category={selectedNotice.extracted.category} />}
              {selectedNotice && <Badge tone="lemon">{selectedNotice.originLabel}</Badge>}
            </div>
            {selectedNotice && (
              <p className="mt-2 leading-relaxed text-navy-ocean">
                <strong className="font-semibold text-navy">Organizer:</strong>{" "}
                {selectedNotice.extracted.organizer ?? "Organizer not specified"} —{" "}
                {selectedNotice.extracted.summary}
              </p>
            )}
          </div>
        )}

        {route === "upload" && apiConfig && (
          <div className="mt-5 rounded-lg border border-glacier bg-ice p-4 text-xs text-navy-ocean">
            <p className="font-semibold text-navy">
              Active Backend Upload Constraints (from /api/v1/config):
            </p>
            <p className="mt-1 font-mono text-navy">
              Max file size: {(apiConfig.maxUploadBytes / (1024 * 1024)).toFixed(0)} MB (
              {apiConfig.maxUploadBytes.toLocaleString()} bytes) · Formats:{" "}
              {apiConfig.allowedMimeTypes.join(", ")}
            </p>
          </div>
        )}

        {route === "saved" && (
          <div className="mt-5 rounded-lg border border-glacier bg-ice p-4 text-xs text-navy-ocean">
            <span className="font-semibold text-navy">Demo session bookmarks selected:</span>{" "}
            <span className="rounded bg-lemon px-1.5 py-0.5 font-mono font-semibold text-navy">
              {savedCount}
            </span>{" "}
            (local preview state only — persistence arrives in Phase 4).
          </div>
        )}
      </Card>
    </div>
  );
}
