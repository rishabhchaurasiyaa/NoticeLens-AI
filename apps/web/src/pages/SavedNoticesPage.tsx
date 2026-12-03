import { useMemo, useState } from "react";
import {
  SavedActionStatusSchema,
  type NoticeCategory,
  type SavedActionStatus,
} from "@noticelens/shared";
import {
  ArrowRight,
  Bookmark,
  Building2,
  Calendar,
  Clock,
  Compass,
  MapPin,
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
  CardFooter,
  EmptyState,
  IconButton,
  SearchInput,
  StatusIndicator,
  type BadgeTone,
} from "../components/ui";
import {
  NOTICE_FILTER_CATEGORIES,
  NOTICE_MODE_LABELS,
  SAVED_ACTION_STATUS_LABELS,
  SAVED_ACTION_STATUS_OPTIONS,
  buildSavedNoticeViews,
  formatDisplayDate,
  getDefaultSavedNoticeIds,
  getSampleNotices,
  querySampleNotices,
  summarizeSavedActionStatuses,
  updateSavedActionStatusMap,
  type SampleNoticeItem,
} from "../data";

export interface SavedNoticesPageProps {
  notices?: readonly SampleNoticeItem[];
  savedIds?: ReadonlySet<string>;
  actionStatusById?: Readonly<Record<string, SavedActionStatus>>;
  completedDeadlineIds?: ReadonlySet<string>;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  onClearSearch?: () => void;
  onToggleSave?: (noticeId: string) => void;
  onUpdateActionStatus?: (noticeId: string, actionStatus: SavedActionStatus) => void;
  onSelectNotice?: (noticeId: string) => void;
  onNavigateToDiscover?: () => void;
  initialSearchQuery?: string;
  initialCategory?: "all" | NoticeCategory;
  initialStatusFilter?: "all" | SavedActionStatus;
  referenceDate?: string;
}

const ACTION_STATUS_BADGE_TONES: Record<SavedActionStatus, BadgeTone> = {
  not_started: "ice",
  in_progress: "lemon",
  completed: "glacier",
};

const ACTION_STATUS_FILTER_OPTIONS: readonly {
  readonly id: "all" | SavedActionStatus;
  readonly label: string;
}[] = [
  { id: "all", label: "All statuses" },
  { id: "not_started", label: "Not started" },
  { id: "in_progress", label: "In progress" },
  { id: "completed", label: "Completed" },
];

export function SavedNoticesPage({
  notices,
  savedIds,
  actionStatusById,
  completedDeadlineIds,
  searchQuery,
  onSearchChange,
  onClearSearch,
  onToggleSave,
  onUpdateActionStatus,
  onSelectNotice,
  onNavigateToDiscover,
  initialSearchQuery = "",
  initialCategory = "all",
  initialStatusFilter = "all",
  referenceDate,
}: SavedNoticesPageProps) {
  const sampleNotices = useMemo(
    () => notices ?? getSampleNotices(referenceDate),
    [notices, referenceDate],
  );

  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(() =>
    getDefaultSavedNoticeIds(sampleNotices),
  );
  const [localActionStatusById, setLocalActionStatusById] = useState<
    Record<string, SavedActionStatus>
  >({});
  const [localSearchQuery, setLocalSearchQuery] = useState(initialSearchQuery);
  const [selectedCategory, setSelectedCategory] = useState<"all" | NoticeCategory>(initialCategory);
  const [selectedStatus, setSelectedStatus] = useState<"all" | SavedActionStatus>(
    initialStatusFilter,
  );

  const effectiveSavedIds = savedIds ?? localSavedIds;
  const effectiveActionStatusById = actionStatusById ?? localActionStatusById;
  const effectiveSearchQuery = searchQuery ?? localSearchQuery;

  const handleSearchChange = (nextQuery: string) => {
    if (onSearchChange) {
      onSearchChange(nextQuery);
    } else {
      setLocalSearchQuery(nextQuery);
    }
  };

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

  const handleStatusChange = (noticeId: string, rawStatus: string) => {
    const parsed = SavedActionStatusSchema.safeParse(rawStatus);
    if (!parsed.success) {
      return;
    }
    if (onUpdateActionStatus) {
      onUpdateActionStatus(noticeId, parsed.data);
      return;
    }
    setLocalActionStatusById((prev) => updateSavedActionStatusMap(prev, noticeId, parsed.data));
  };

  const handleResetFilters = () => {
    setSelectedCategory("all");
    setSelectedStatus("all");
    handleSearchChange("");
    onClearSearch?.();
  };

  const allSavedEntries = useMemo(
    () =>
      buildSavedNoticeViews(
        sampleNotices,
        effectiveSavedIds,
        effectiveActionStatusById,
        referenceDate,
        completedDeadlineIds,
      ),
    [sampleNotices, effectiveSavedIds, effectiveActionStatusById, referenceDate, completedDeadlineIds],
  );

  const statusCounts = useMemo(
    () => summarizeSavedActionStatuses(allSavedEntries),
    [allSavedEntries],
  );

  const filteredEntries = useMemo(() => {
    const matchedIds = new Set(
      querySampleNotices(
        allSavedEntries.map((entry) => entry.notice),
        {
          query: effectiveSearchQuery,
          category: selectedCategory,
        },
      ).map((notice) => notice.noticeId),
    );

    return allSavedEntries.filter((entry) => {
      if (!matchedIds.has(entry.notice.noticeId)) {
        return false;
      }
      if (selectedStatus !== "all" && entry.actionStatus !== selectedStatus) {
        return false;
      }
      return true;
    });
  }, [allSavedEntries, effectiveSearchQuery, selectedCategory, selectedStatus]);

  const hasActiveFilters =
    selectedCategory !== "all" ||
    selectedStatus !== "all" ||
    effectiveSearchQuery.trim().length > 0;

  const selectedCategoryLabel =
    NOTICE_FILTER_CATEGORIES.find((cat) => cat.id === selectedCategory)?.label ?? "All";

  return (
    <div className="min-w-0 space-y-6">
      {/* Session-only Demo Notice */}
      <StatusIndicator
        tone="ocean"
        label="Demo Workspace — Saved notices and action statuses are session-only (not persisted to a database)."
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
              <Badge tone="glacier">Sample Demo Bookmarks</Badge>
              <Badge tone="ocean">Session State Only</Badge>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-pure-white sm:text-2xl">
              Saved Opportunities
            </h2>
            <p className="text-sm leading-relaxed text-muted-ice">
              Review bookmarked campus notices, track your action progress during this session, and
              open structured details anytime.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:shrink-0">
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Saved</p>
              <p className="mt-0.5 text-lg font-bold text-lemon tabular-nums">{statusCounts.total}</p>
            </div>
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Not started</p>
              <p className="mt-0.5 text-lg font-bold text-pure-white tabular-nums">
                {statusCounts.notStarted}
              </p>
            </div>
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">In progress</p>
              <p className="mt-0.5 text-lg font-bold text-glacier tabular-nums">
                {statusCounts.inProgress}
              </p>
            </div>
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Completed</p>
              <p className="mt-0.5 text-lg font-bold text-ice tabular-nums">
                {statusCounts.completed}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Search & Filter Controls */}
      {allSavedEntries.length > 0 && (
        <Card tone="dark" className="min-w-0 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput
              id="saved-notice-search"
              surface="dark"
              value={effectiveSearchQuery}
              onChange={handleSearchChange}
              placeholder="Search saved notices by title, organizer, or summary..."
              label="Search saved notices by title, organizer, or summary"
              className="flex-1"
            />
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

          <div className="min-w-0 space-y-3 border-t border-navy-ocean pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-ice">
              <span className="font-medium text-ice">Filter by category &amp; progress</span>
              <span className="tabular-nums">
                Showing {filteredEntries.length} of {allSavedEntries.length} saved
              </span>
            </div>

            <CategoryFilterBar
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              scrollableOnMobile
            />

            <div
              role="group"
              aria-label="Filter saved notices by action status"
              className="flex max-w-full flex-wrap items-center gap-2"
            >
              {ACTION_STATUS_FILTER_OPTIONS.map((option) => {
                const isSelected = selectedStatus === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedStatus(option.id)}
                    aria-pressed={isSelected}
                    className={[
                      "inline-flex h-9 shrink-0 items-center rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lemon",
                      isSelected
                        ? "border-[#D8CA3E] bg-lemon font-semibold text-navy"
                        : "border-glacier/30 bg-navy text-ice hover:border-glacier/70 hover:text-pure-white",
                    ].join(" ")}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {/* Results Grid or Empty States */}
      <section aria-labelledby="saved-results-heading" className="min-w-0 space-y-4">
        <h3 id="saved-results-heading" className="sr-only">
          Saved opportunities list
        </h3>

        {allSavedEntries.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-5 w-5" aria-hidden="true" />}
            title="No saved opportunities yet"
            description="Bookmark campus events, internships, or scholarships on Discover or Dashboard to track your progress here during this session."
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
        ) : filteredEntries.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" aria-hidden="true" />}
            title="No saved notices match your filters"
            description={
              effectiveSearchQuery.trim()
                ? `No saved notices matched "${effectiveSearchQuery.trim()}" under ${selectedCategoryLabel}.`
                : "No saved notices match the selected category and action status filters."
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
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredEntries.map(({ notice, deadline, actionStatus }) => {
              const { extracted } = notice;
              const selectId = `saved-action-status-${notice.noticeId}`;

              return (
                <Card
                  key={notice.noticeId}
                  tone="light"
                  hoverable
                  className="flex h-full min-w-0 flex-col"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CategoryBadge category={extracted.category} />
                      <Badge tone={ACTION_STATUS_BADGE_TONES[actionStatus]}>
                        {SAVED_ACTION_STATUS_LABELS[actionStatus]}
                      </Badge>
                    </div>
                    <IconButton
                      variant="outline"
                      size="sm"
                      active
                      aria-pressed
                      aria-label={`Remove ${extracted.title} from saved opportunities`}
                      onClick={() => handleToggleSave(notice.noticeId)}
                    >
                      <Bookmark className="h-4 w-4 fill-current" aria-hidden="true" />
                    </IconButton>
                  </div>

                  <div className="mt-3 min-w-0 space-y-1.5">
                    <h3 className="text-base font-semibold leading-snug wrap-break-word text-navy">
                      {extracted.title}
                    </h3>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-navy-ocean">
                      <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {extracted.organizer ?? "Organizer not specified"}
                      </span>
                    </p>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-navy-ocean">
                    {extracted.summary}
                  </p>

                  {/* Notice Schedule & Deadline Snapshot */}
                  <div className="mt-4 space-y-2 border-t border-glacier/50 pt-3.5 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex shrink-0 items-center gap-1.5 text-navy-ocean">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Event date</span>
                      </span>
                      <span className="text-right font-medium text-navy tabular-nums">
                        {formatDisplayDate(extracted.eventStart)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <span className="flex shrink-0 items-center gap-1.5 text-navy-ocean">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Reg. deadline</span>
                      </span>
                      <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                        {extracted.registrationDeadline && (
                          <span className="font-semibold text-navy tabular-nums">
                            {formatDisplayDate(extracted.registrationDeadline)}
                          </span>
                        )}
                        <DeadlineStateBadge state={deadline.displayState} />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-1.5 text-navy-ocean">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{extracted.venue ?? "Venue not specified"}</span>
                      </span>
                      <span className="shrink-0 font-medium text-navy">
                        {NOTICE_MODE_LABELS[extracted.mode]}
                      </span>
                    </div>
                  </div>

                  {/* Session Action Status Control */}
                  <div className="mt-4 rounded-lg border border-glacier bg-ice p-3">
                    <label
                      htmlFor={selectId}
                      className="block text-[11px] font-semibold tracking-wide text-navy uppercase"
                    >
                      Action status (session only)
                    </label>
                    <select
                      id={selectId}
                      value={actionStatus}
                      aria-label={`Action status for ${extracted.title}`}
                      onChange={(event) => handleStatusChange(notice.noticeId, event.target.value)}
                      className="mt-1.5 h-9 w-full rounded-lg border border-glacier bg-pure-white px-2.5 text-xs font-semibold text-navy focus-visible:outline-2 focus-visible:outline-lemon"
                    >
                      {SAVED_ACTION_STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <CardFooter className="mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Bookmark className="h-3.5 w-3.5 fill-current" aria-hidden="true" />}
                      aria-label={`Remove ${extracted.title} from saved opportunities`}
                      onClick={() => handleToggleSave(notice.noticeId)}
                    >
                      Remove
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                      aria-label={`View details for ${extracted.title}`}
                      onClick={() => onSelectNotice?.(notice.noticeId)}
                    >
                      View Details
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
