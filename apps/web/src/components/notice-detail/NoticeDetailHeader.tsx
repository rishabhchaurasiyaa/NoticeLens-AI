import {
  ArrowLeft,
  Bookmark,
  Building2,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  RotateCcw,
} from "lucide-react";
import {
  SavedActionStatusSchema,
  type DeadlineDisplayState,
  type SavedActionStatus,
} from "@noticelens/shared";
import { SAVED_ACTION_STATUS_OPTIONS, type SampleNoticeItem } from "../../data";
import { CategoryBadge, DeadlineStateBadge } from "../dashboard/CategoryAndDeadlineBadges";
import { Badge, Button, Card } from "../ui";

export interface NoticeDetailHeaderProps {
  notice: SampleNoticeItem;
  deadlineState?: DeadlineDisplayState;
  deadlineId?: string;
  isSaved: boolean;
  actionStatus?: SavedActionStatus;
  onToggleSave: (noticeId: string) => void;
  onUpdateActionStatus?: (noticeId: string, status: SavedActionStatus) => void;
  onToggleDeadlineComplete?: (deadlineId: string) => void;
  returnRouteLabel?: string;
  onBackToOrigin?: () => void;
  onBackToDiscover: () => void;
  onBackToDashboard: () => void;
}

export function NoticeDetailHeader({
  notice,
  deadlineState,
  deadlineId,
  isSaved,
  actionStatus = "not_started",
  onToggleSave,
  onUpdateActionStatus,
  onToggleDeadlineComplete,
  returnRouteLabel,
  onBackToOrigin,
  onBackToDiscover,
  onBackToDashboard,
}: NoticeDetailHeaderProps) {
  const { extracted } = notice;
  const isDeadlineCompleted = deadlineState === "completed";

  const handleStatusChange = (rawStatus: string) => {
    const parsed = SavedActionStatusSchema.safeParse(rawStatus);
    if (parsed.success) {
      onUpdateActionStatus?.(notice.noticeId, parsed.data);
    }
  };

  return (
    <Card tone="dark" className="border-l-4 border-l-lemon p-5 sm:p-6">
      <div className="flex flex-col gap-5">
        {/* Top Navigation Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-navy-ocean pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {onBackToOrigin && returnRouteLabel && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                onClick={onBackToOrigin}
              >
                {returnRouteLabel}
              </Button>
            )}
            <Button
              variant="outlineDark"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              onClick={onBackToDiscover}
            >
              Back to Discover
            </Button>
            <Button
              variant="outlineDark"
              size="sm"
              leftIcon={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
              onClick={onBackToDashboard}
            >
              Back to Dashboard
            </Button>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-ice">
            <Compass className="h-3.5 w-3.5 text-glacier" aria-hidden="true" />
            <span className="font-mono">{notice.noticeId}</span>
          </div>
        </div>

        {/* Title & Actions Row */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={extracted.category} />
              <Badge tone="ice">{notice.originLabel}</Badge>
              {deadlineState && <DeadlineStateBadge state={deadlineState} />}
            </div>

            <h2 className="wrap-break-word text-xl font-bold leading-snug tracking-tight text-pure-white sm:text-2xl">
              {extracted.title}
            </h2>

            <p className="flex items-center gap-2 text-sm font-medium text-glacier">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="wrap-break-word">
                {extracted.organizer ?? "Organizer not specified"}
              </span>
            </p>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2.5 pt-1 lg:pt-0">
            {isSaved && onUpdateActionStatus && (
              <div className="flex items-center gap-2 rounded-lg border border-glacier/35 bg-navy-ocean px-2.5 py-1.5">
                <label
                  htmlFor={`detail-action-status-${notice.noticeId}`}
                  className="text-[11px] font-medium text-glacier"
                >
                  Status
                </label>
                <select
                  id={`detail-action-status-${notice.noticeId}`}
                  value={actionStatus}
                  aria-label={`Action status for ${extracted.title}`}
                  onChange={(event) => handleStatusChange(event.target.value)}
                  className="rounded border border-glacier/40 bg-navy px-2 py-1 text-xs font-semibold text-pure-white focus-visible:outline-2 focus-visible:outline-lemon"
                >
                  {SAVED_ACTION_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {deadlineId && onToggleDeadlineComplete && (
              <Button
                variant={isDeadlineCompleted ? "outlineDark" : "secondary"}
                size="md"
                leftIcon={
                  isDeadlineCompleted ? (
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  )
                }
                aria-pressed={isDeadlineCompleted}
                aria-label={
                  isDeadlineCompleted
                    ? `Reopen deadline for ${extracted.title}`
                    : `Mark deadline complete for ${extracted.title}`
                }
                onClick={() => onToggleDeadlineComplete(deadlineId)}
              >
                {isDeadlineCompleted ? "Reopen Deadline" : "Mark Deadline Complete"}
              </Button>
            )}

            <Button
              variant={isSaved ? "primary" : "secondary"}
              size="md"
              leftIcon={
                <Bookmark
                  className={["h-4 w-4", isSaved ? "fill-current" : ""].join(" ")}
                  aria-hidden="true"
                />
              }
              aria-pressed={isSaved}
              aria-label={
                isSaved
                  ? `Remove ${extracted.title} from saved opportunities`
                  : `Save ${extracted.title} to opportunities`
              }
              onClick={() => onToggleSave(notice.noticeId)}
            >
              {isSaved ? "Saved Opportunity" : "Save Opportunity"}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
