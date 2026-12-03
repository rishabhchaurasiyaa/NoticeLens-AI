import { useMemo, useState } from "react";
import type { NoticeCategory } from "@noticelens/shared";
import {
  ArrowRight,
  Bookmark,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Compass,
  Globe,
  RotateCcw,
  SearchX,
} from "lucide-react";
import {
  CategoryBadge,
  DeadlineStateBadge,
} from "../components/dashboard/CategoryAndDeadlineBadges";
import { CategoryFilterBar } from "../components/dashboard/CategoryFilterBar";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  IconButton,
  SearchInput,
  SectionHeader,
  StatusIndicator,
  type BadgeTone,
} from "../components/ui";
import {
  NOTICE_FILTER_CATEGORIES,
  buildNoticeDeadlines,
  formatDeadlineMetadata,
  getDefaultSavedNoticeIds,
  getSampleNotices,
  groupDeadlinesByDisplayState,
  querySampleNotices,
  toggleDeadlineCompletionSet,
  type SampleDeadlineView,
  type SampleNoticeItem,
} from "../data";

export interface DeadlinesPageProps {
  notices?: readonly SampleNoticeItem[];
  savedIds?: ReadonlySet<string>;
  completedDeadlineIds?: ReadonlySet<string>;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  onClearSearch?: () => void;
  onToggleSave?: (noticeId: string) => void;
  onToggleDeadlineComplete?: (deadlineId: string) => void;
  onSelectNotice?: (noticeId: string) => void;
  onNavigateToDiscover?: () => void;
  initialSearchQuery?: string;
  initialCategory?: "all" | NoticeCategory;
  initialSavedOnly?: boolean;
  referenceDate?: string;
}

interface DeadlineGroupConfig {
  readonly id: "dueSoon" | "upcoming" | "past" | "undated" | "completed";
  readonly title: string;
  readonly description: string;
  readonly badgeLabel: string;
  readonly badgeTone: BadgeTone;
  readonly emptyMessage: string;
}

const DEADLINE_GROUP_CONFIGS: readonly DeadlineGroupConfig[] = [
  {
    id: "dueSoon",
    title: "Due soon",
    description: "Registration deadlines falling within the next 0–7 calendar days.",
    badgeLabel: "0–7 days",
    badgeTone: "lemon",
    emptyMessage: "No deadlines due within 0–7 days under current filters.",
  },
  {
    id: "upcoming",
    title: "Upcoming",
    description: "Scheduled deadlines more than 7 calendar days away.",
    badgeLabel: "> 7 days",
    badgeTone: "glacier",
    emptyMessage: "No upcoming deadlines beyond 7 days under current filters.",
  },
  {
    id: "past",
    title: "Past",
    description: "Deadlines fewer than 0 days remaining relative to today's calendar date.",
    badgeLabel: "< 0 days",
    badgeTone: "ice",
    emptyMessage: "No past deadlines in this view.",
  },
  {
    id: "undated",
    title: "Date not specified",
    description:
      "Notices with missing or unknown registration dates (never substituted with today's date).",
    badgeLabel: "Null / unknown",
    badgeTone: "ice",
    emptyMessage: "No undated notices in this view.",
  },
  {
    id: "completed",
    title: "Completed",
    description: "Deadlines marked completed during this session. Reopen anytime to restore bucket.",
    badgeLabel: "Session completed",
    badgeTone: "ocean",
    emptyMessage:
      "No deadlines marked complete yet. Mark any deadline complete to track finished items here.",
  },
];

export function DeadlinesPage({
  notices,
  savedIds,
  completedDeadlineIds,
  searchQuery,
  onSearchChange,
  onClearSearch,
  onToggleSave,
  onToggleDeadlineComplete,
  onSelectNotice,
  onNavigateToDiscover,
  initialSearchQuery = "",
  initialCategory = "all",
  initialSavedOnly = false,
  referenceDate,
}: DeadlinesPageProps) {
  const sampleNotices = useMemo(
    () => notices ?? getSampleNotices(referenceDate),
    [notices, referenceDate],
  );

  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(() =>
    getDefaultSavedNoticeIds(sampleNotices),
  );
  const [localCompletedIds, setLocalCompletedIds] = useState<Set<string>>(() => new Set());
  const [localSearchQuery, setLocalSearchQuery] = useState(initialSearchQuery);
  const [selectedCategory, setSelectedCategory] = useState<"all" | NoticeCategory>(initialCategory);
  const [savedOnly, setSavedOnly] = useState(initialSavedOnly);

  const effectiveSavedIds = savedIds ?? localSavedIds;
  const effectiveCompletedIds = completedDeadlineIds ?? localCompletedIds;
  const effectiveSearchQuery = searchQuery ?? localSearchQuery;

  const handleToggleSave = (noticeId: string) => {
    if (onToggleSave) {
      onToggleSave(noticeId);
      return;
    }
    setLocalSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(noticeId)) {
        next.delete(noticeId);
      } else {
        next.add(noticeId);
      }
      return next;
    });
  };

  const handleSearchChange = (nextQuery: string) => {
    if (onSearchChange) {
      onSearchChange(nextQuery);
    } else {
      setLocalSearchQuery(nextQuery);
    }
  };

  const handleToggleComplete = (deadlineId: string) => {
    if (onToggleDeadlineComplete) {
      onToggleDeadlineComplete(deadlineId);
      return;
    }
    setLocalCompletedIds((prev) => toggleDeadlineCompletionSet(prev, deadlineId));
  };

  const handleResetFilters = () => {
    setSelectedCategory("all");
    setSavedOnly(false);
    handleSearchChange("");
    onClearSearch?.();
  };

  const allDeadlines = useMemo(
    () => buildNoticeDeadlines(sampleNotices, referenceDate, effectiveCompletedIds),
    [sampleNotices, referenceDate, effectiveCompletedIds],
  );

  const filteredDeadlines = useMemo(() => {
    const matchedNoticeIds = new Set(
      querySampleNotices(sampleNotices, {
        query: effectiveSearchQuery,
        category: selectedCategory,
      }).map((notice) => notice.noticeId),
    );

    return allDeadlines.filter((item) => {
      if (!matchedNoticeIds.has(item.record.noticeId)) {
        return false;
      }
      if (savedOnly && !effectiveSavedIds.has(item.record.noticeId)) {
        return false;
      }
      return true;
    });
  }, [allDeadlines, sampleNotices, effectiveSearchQuery, selectedCategory, savedOnly, effectiveSavedIds]);

  const grouped = useMemo(
    () => groupDeadlinesByDisplayState(filteredDeadlines),
    [filteredDeadlines],
  );

  const hasActiveFilters =
    selectedCategory !== "all" || savedOnly || effectiveSearchQuery.trim().length > 0;

  const selectedCategoryLabel =
    NOTICE_FILTER_CATEGORIES.find((cat) => cat.id === selectedCategory)?.label ?? "All";

  const renderDeadlineCard = (item: SampleDeadlineView) => {
    const isCompleted = item.displayState === "completed";
    const isSaved = effectiveSavedIds.has(item.record.noticeId);
    const meta = formatDeadlineMetadata(item.record, referenceDate);

    return (
      <Card key={item.record.deadlineId} tone="light" padding="sm" className="min-w-0">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <CategoryBadge category={item.category} />
                <DeadlineStateBadge state={item.displayState} />
                {isSaved && <Badge tone="lemon">Saved</Badge>}
              </div>
              <IconButton
                variant="outline"
                size="sm"
                active={isSaved}
                aria-pressed={isSaved}
                aria-label={
                  isSaved
                    ? `Remove ${item.noticeTitle} from saved opportunities`
                    : `Save ${item.noticeTitle} to opportunities`
                }
                onClick={() => handleToggleSave(item.record.noticeId)}
              >
                <Bookmark
                  className={["h-4 w-4", isSaved ? "fill-current" : ""].join(" ")}
                  aria-hidden="true"
                />
              </IconButton>
            </div>

            <div className="min-w-0">
              <h4 className="text-base font-semibold leading-snug wrap-break-word text-navy">
                {item.noticeTitle}
              </h4>
              <p className="mt-0.5 text-xs font-medium text-navy-ocean">
                {item.organizer} · {item.record.label}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-lg border border-glacier bg-ice p-3 text-xs sm:grid-cols-2">
              <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-start">
                <span className="flex items-center gap-1.5 font-semibold text-navy">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-navy-ocean" aria-hidden="true" />
                  <span className="tabular-nums">{meta.dateText}</span>
                </span>
                {item.record.date && (
                  <Badge tone={item.displayState === "due_soon" ? "lemon" : "navy"} size="sm">
                    {meta.relativeText}
                  </Badge>
                )}
              </div>

              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-navy-ocean">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{meta.precisionText}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-navy">
                  <Globe className="h-3.5 w-3.5 shrink-0 text-navy-ocean" aria-hidden="true" />
                  <span>{meta.timezoneText}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              variant={isCompleted ? "outline" : "primary"}
              size="sm"
              leftIcon={
                isCompleted ? (
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )
              }
              aria-label={
                isCompleted
                  ? `Reopen deadline for ${item.noticeTitle}`
                  : `Mark deadline complete for ${item.noticeTitle}`
              }
              onClick={() => handleToggleComplete(item.record.deadlineId)}
            >
              {isCompleted ? "Reopen" : "Mark Complete"}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
              aria-label={`View details for ${item.noticeTitle}`}
              onClick={() => onSelectNotice?.(item.record.noticeId)}
            >
              View Details
            </Button>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* Session-only Notice */}
      <StatusIndicator
        tone="ocean"
        label="Demo Workspace — Deadline completion states are session-only (not persisted to a database). Dates use calendar-safe UTC parsing."
        action={
          <Badge tone="glacier" size="sm">
            Session Only
          </Badge>
        }
      />

      {/* Page Header */}
      <Card tone="dark" className="border-l-4 border-l-lemon p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="glacier">Calendar-Safe Buckets</Badge>
              <Badge tone="ocean">Session State Only</Badge>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-pure-white sm:text-2xl">
              Deadline Tracker
            </h2>
            <p className="text-sm leading-relaxed text-muted-ice">
              Monitor registration deadlines across Due soon, Upcoming, Past, Date not specified,
              and Completed groups without timezone drift.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:shrink-0">
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3 py-2">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Due soon</p>
              <p className="mt-0.5 text-lg font-bold text-lemon tabular-nums">
                {grouped.dueSoon.length}
              </p>
            </div>
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3 py-2">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Upcoming</p>
              <p className="mt-0.5 text-lg font-bold text-glacier tabular-nums">
                {grouped.upcoming.length}
              </p>
            </div>
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3 py-2">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Past</p>
              <p className="mt-0.5 text-lg font-bold text-pure-white tabular-nums">
                {grouped.past.length}
              </p>
            </div>
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3 py-2">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Undated</p>
              <p className="mt-0.5 text-lg font-bold text-ice tabular-nums">
                {grouped.undated.length}
              </p>
            </div>
            <div className="col-span-2 rounded-lg border border-glacier/30 bg-navy-ocean px-3 py-2 sm:col-span-1">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Completed</p>
              <p className="mt-0.5 text-lg font-bold text-glacier tabular-nums">
                {grouped.completed.length}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Search & Filter Controls */}
      {allDeadlines.length > 0 && (
        <Card tone="dark" className="min-w-0 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput
              id="deadlines-notice-search"
              surface="dark"
              value={effectiveSearchQuery}
              onChange={handleSearchChange}
              placeholder="Filter deadlines by title, organizer, or summary..."
              label="Filter deadlines by title, organizer, or summary"
              className="flex-1"
            />
            <Button
              variant={savedOnly ? "primary" : "outlineDark"}
              size="md"
              leftIcon={
                <Bookmark
                  className={["h-4 w-4", savedOnly ? "fill-current" : ""].join(" ")}
                  aria-hidden="true"
                />
              }
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((prev) => !prev)}
              className="w-full sm:w-auto"
            >
              {savedOnly ? "Saved Only" : "Show Saved Only"}
            </Button>
            <Button
              variant="outlineDark"
              size="md"
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              className="w-full sm:w-auto"
            >
              Reset Filters
            </Button>
          </div>

          <div className="min-w-0 space-y-2.5 border-t border-navy-ocean pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-ice">
              <span className="font-medium text-ice">Filter by category</span>
              <span className="tabular-nums">
                Showing {filteredDeadlines.length} of {allDeadlines.length} deadlines
              </span>
            </div>

            <CategoryFilterBar
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              scrollableOnMobile
            />
          </div>
        </Card>
      )}

      {/* Main Content or Empty States */}
      {allDeadlines.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
          title="No deadlines to display"
          description="Deadlines extracted from sample or uploaded campus notices will appear here grouped by urgency."
          action={
            <Button
              variant="primary"
              size="md"
              leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
              onClick={onNavigateToDiscover}
            >
              Explore Discover
            </Button>
          }
        />
      ) : filteredDeadlines.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-5 w-5" aria-hidden="true" />}
          title="No matching deadlines"
          description={
            effectiveSearchQuery.trim()
              ? `No deadlines matched "${effectiveSearchQuery.trim()}" under ${selectedCategoryLabel}${savedOnly ? " (saved only)" : ""}.`
              : "No deadlines match the selected filters."
          }
          action={
            <Button
              variant="primary"
              size="md"
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              onClick={handleResetFilters}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-7">
          {DEADLINE_GROUP_CONFIGS.map((groupConfig) => {
            const items = grouped[groupConfig.id];
            const headingId = `deadlines-group-${groupConfig.id}`;

            return (
              <section key={groupConfig.id} aria-labelledby={headingId} className="space-y-3">
                <SectionHeader
                  headingId={headingId}
                  surface="dark"
                  title={`${groupConfig.title} (${items.length})`}
                  description={groupConfig.description}
                  badge={<Badge tone={groupConfig.badgeTone}>{groupConfig.badgeLabel}</Badge>}
                />

                {items.length === 0 ? (
                  <p className="rounded-xl border border-glacier/30 bg-navy-deep px-4 py-3 text-xs text-muted-ice">
                    {groupConfig.emptyMessage}
                  </p>
                ) : (
                  <div className="space-y-3">{items.map(renderDeadlineCard)}</div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
