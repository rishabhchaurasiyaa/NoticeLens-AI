import { useMemo, useState } from "react";
import type { NoticeCategory } from "@noticelens/shared";
import {
  ArrowRight,
  Bookmark,
  Building2,
  Calendar,
  Clock,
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
} from "../components/ui";
import {
  NOTICE_FILTER_CATEGORIES,
  NOTICE_MODE_LABELS,
  buildNoticeDeadlines,
  countSavedNotices,
  formatDisplayDate,
  getDefaultSavedNoticeIds,
  getSampleNotices,
  querySampleNotices,
} from "../data";

export interface DiscoverPageProps {
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  onClearSearch?: () => void;
  savedIds?: ReadonlySet<string>;
  completedDeadlineIds?: ReadonlySet<string>;
  onToggleSave?: (noticeId: string) => void;
  onSelectNotice?: (noticeId: string) => void;
  initialSearchQuery?: string;
  initialCategory?: "all" | NoticeCategory;
  referenceDate?: string;
}

function formatEventWindow(eventStart: string | null, eventEnd: string | null): string {
  if (!eventStart) {
    return "Not specified in notice";
  }
  const formattedStart = formatDisplayDate(eventStart);
  if (!eventEnd || eventEnd === eventStart) {
    return formattedStart;
  }
  return `${formattedStart} – ${formatDisplayDate(eventEnd)}`;
}

export function DiscoverPage({
  searchQuery,
  onSearchChange,
  onClearSearch,
  savedIds,
  completedDeadlineIds,
  onToggleSave,
  onSelectNotice,
  initialSearchQuery = "",
  initialCategory = "all",
  referenceDate,
}: DiscoverPageProps) {
  const sampleNotices = useMemo(() => getSampleNotices(referenceDate), [referenceDate]);

  const [localSearchQuery, setLocalSearchQuery] = useState(initialSearchQuery);
  const [selectedCategory, setSelectedCategory] = useState<"all" | NoticeCategory>(initialCategory);
  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(() =>
    getDefaultSavedNoticeIds(sampleNotices),
  );

  const effectiveSearchQuery = searchQuery ?? localSearchQuery;
  const effectiveSavedIds = savedIds ?? localSavedIds;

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

  const handleResetFilters = () => {
    setSelectedCategory("all");
    handleSearchChange("");
    onClearSearch?.();
  };

  const filteredNotices = useMemo(
    () =>
      querySampleNotices(sampleNotices, {
        query: effectiveSearchQuery,
        category: selectedCategory,
      }),
    [sampleNotices, effectiveSearchQuery, selectedCategory],
  );

  const deadlineStateByNoticeId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof buildNoticeDeadlines>[number]>();
    for (const item of buildNoticeDeadlines(sampleNotices, referenceDate, completedDeadlineIds)) {
      map.set(item.record.noticeId, item);
    }
    return map;
  }, [sampleNotices, referenceDate, completedDeadlineIds]);

  const savedCount = useMemo(
    () => countSavedNotices(sampleNotices, effectiveSavedIds),
    [sampleNotices, effectiveSavedIds],
  );

  const hasActiveFilters =
    selectedCategory !== "all" || effectiveSearchQuery.trim().length > 0;

  const selectedCategoryLabel =
    NOTICE_FILTER_CATEGORIES.find((cat) => cat.id === selectedCategory)?.label ?? "All";

  return (
    <div className="min-w-0 space-y-6">
      {/* Demo Sample Context Banner */}
      <StatusIndicator
        tone="ocean"
        label="Demo Workspace — Curated sample campus notices (not Gemini-extracted)."
        action={
          <Badge tone="glacier" size="sm">
            Sample Data
          </Badge>
        }
      />

      {/* A. Page Header */}
      <Card tone="dark" className="border-l-4 border-l-lemon p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="glacier">Sample Campus Catalog</Badge>
              <Badge tone="ocean">Schema-Validated Demo</Badge>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-pure-white sm:text-2xl">
              Discover Opportunities
            </h2>
            <p className="text-sm leading-relaxed text-muted-ice">
              Explore campus events, internships, scholarships and more.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-4 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Showing</p>
              <p className="mt-0.5 text-lg font-bold text-pure-white tabular-nums">
                {filteredNotices.length} of {sampleNotices.length}
              </p>
            </div>
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-4 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Saved</p>
              <p className="mt-0.5 text-lg font-bold text-lemon tabular-nums">{savedCount}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* B. Search Section & C. Category Filters */}
      <Card tone="dark" className="min-w-0 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchInput
            id="discover-notice-search"
            surface="dark"
            value={effectiveSearchQuery}
            onChange={handleSearchChange}
            placeholder="Search by notice title, organizer, or summary..."
            label="Search opportunities by title, organizer, or summary"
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

        <div className="min-w-0 space-y-2.5 border-t border-navy-ocean pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-ice">
            <span className="font-medium text-ice">Filter by category</span>
            <span className="tabular-nums">
              {hasActiveFilters
                ? `Active: ${selectedCategoryLabel}${
                    effectiveSearchQuery.trim() ? ` · "${effectiveSearchQuery.trim()}"` : ""
                  }`
                : `${sampleNotices.length} sample notices available`}
            </span>
          </div>

          <CategoryFilterBar
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            scrollableOnMobile
          />
        </div>
      </Card>

      {/* D. Opportunity Cards / E. Empty State */}
      <section aria-labelledby="discover-results-heading" className="min-w-0 space-y-4">
        <h3 id="discover-results-heading" className="sr-only">
          Campus opportunity results
        </h3>

        {filteredNotices.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" aria-hidden="true" />}
            title="No matching opportunities found"
            description={
              effectiveSearchQuery.trim()
                ? `No sample notices matched "${effectiveSearchQuery.trim()}" under the ${selectedCategoryLabel} filter.`
                : `No sample notices were found in the ${selectedCategoryLabel} category.`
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
            {filteredNotices.map((notice) => {
              const isSaved = effectiveSavedIds.has(notice.noticeId);
              const deadlineInfo = deadlineStateByNoticeId.get(notice.noticeId);
              const { extracted } = notice;

              return (
                <Card
                  key={notice.noticeId}
                  tone="light"
                  hoverable
                  className="flex h-full flex-col"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CategoryBadge category={extracted.category} />
                      <Badge tone="ice">{notice.originLabel}</Badge>
                    </div>
                    <IconButton
                      variant="outline"
                      size="sm"
                      active={isSaved}
                      aria-pressed={isSaved}
                      aria-label={
                        isSaved
                          ? `Remove ${extracted.title} from saved opportunities`
                          : `Save ${extracted.title} to opportunities`
                      }
                      onClick={() => handleToggleSave(notice.noticeId)}
                    >
                      <Bookmark
                        className={["h-4 w-4", isSaved ? "fill-current" : ""].join(" ")}
                        aria-hidden="true"
                      />
                    </IconButton>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <h3 className="text-base font-semibold leading-snug text-navy">
                      {extracted.title}
                    </h3>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-navy-ocean">
                      <Building2
                        className="h-3.5 w-3.5 shrink-0 text-navy-ocean"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {extracted.organizer ?? "Organizer not specified"}
                      </span>
                    </p>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-navy-ocean">
                    {extracted.summary}
                  </p>

                  {extracted.eligibility.length > 0 && (
                    <div className="mt-3 rounded-lg border border-glacier bg-ice p-3">
                      <p className="text-[11px] font-semibold tracking-wide text-navy uppercase">
                        Eligibility summary (verify source)
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-navy-ocean">
                        {extracted.eligibility.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {extracted.uncertainties.length > 0 && (
                    <p className="mt-2.5 rounded-md border border-glacier bg-ice px-2.5 py-1.5 text-xs text-navy">
                      <strong className="font-semibold">Note:</strong>{" "}
                      {extracted.uncertainties.join(" ")}
                    </p>
                  )}

                  <div className="mt-auto space-y-2 border-t border-glacier/50 pt-3.5 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex shrink-0 items-center gap-1.5 text-navy-ocean">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Event date</span>
                      </span>
                      <span className="text-right font-medium text-navy tabular-nums">
                        {formatEventWindow(extracted.eventStart, extracted.eventEnd)}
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
                        {deadlineInfo && (
                          <DeadlineStateBadge state={deadlineInfo.displayState} />
                        )}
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

                  <CardFooter className="mt-4">
                    <Button
                      variant={isSaved ? "primary" : "outline"}
                      size="sm"
                      leftIcon={
                        <Bookmark
                          className={["h-3.5 w-3.5", isSaved ? "fill-current" : ""].join(" ")}
                          aria-hidden="true"
                        />
                      }
                      aria-pressed={isSaved}
                      aria-label={isSaved ? `Saved ${extracted.title}` : `Save ${extracted.title}`}
                      onClick={() => handleToggleSave(notice.noticeId)}
                    >
                      {isSaved ? "Saved" : "Save"}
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
