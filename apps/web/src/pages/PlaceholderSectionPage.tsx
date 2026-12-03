import type { ApiConfig } from "@noticelens/shared";
import { ArrowLeft, Bookmark, CalendarClock, Compass, UploadCloud, UserRound } from "lucide-react";
import type { AppRouteId } from "../components/layout/AppShell";
import { Badge, Button, Card, EmptyState } from "../components/ui";

export interface PlaceholderSectionPageProps {
  route: Exclude<AppRouteId, "dashboard" | "diagnostics">;
  apiConfig?: ApiConfig;
  savedCount: number;
  onReturnDashboard: () => void;
}

const SECTION_COPY: Record<
  Exclude<AppRouteId, "dashboard" | "diagnostics">,
  {
    title: string;
    phase: string;
    description: string;
  }
> = {
  discover: {
    title: "Discover Campus Notices",
    phase: "Planned for Phase 1.2 / Phase 4",
    description:
      "Full keyword search, category filtering, and notice detail inspection with side-by-side source document previews will be enabled here.",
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
      "Persistent saved opportunities and action checklists across sessions. Use the Dashboard bookmark buttons to preview local demo saving.",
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

function renderIcon(route: Exclude<AppRouteId, "dashboard" | "diagnostics">) {
  switch (route) {
    case "discover":
      return <Compass className="h-5 w-5" aria-hidden="true" />;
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
  onReturnDashboard,
}: PlaceholderSectionPageProps) {
  const copy = SECTION_COPY[route];

  return (
    <div className="space-y-6">
      <Card tone="light">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Badge tone="glacier">{copy.phase}</Badge>
          <Badge tone="navy">Phase 1.1 Shell Preview</Badge>
        </div>

        <EmptyState
          icon={renderIcon(route)}
          title={copy.title}
          description={copy.description}
          action={
            <Button
              variant="primary"
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              onClick={onReturnDashboard}
            >
              Back to Dashboard
            </Button>
          }
        />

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
