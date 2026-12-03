import { useMemo, useState } from "react";
import type { NoticeCategory } from "@noticelens/shared";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  UploadCloud,
} from "lucide-react";
import type { AppRouteId } from "../components/layout/AppShell";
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
  LoadingState,
  SectionHeader,
  StatusIndicator,
} from "../components/ui";
import {
  NOTICE_MODE_LABELS,
  SAMPLE_STUDENT_PROFILE,
  buildNoticeDeadlines,
  calculateDashboardStats,
  formatDisplayDate,
  getSampleNotices,
  querySampleNotices,
  selectRecommendedNotices,
  selectUpcomingDeadlines,
  type SampleStudentProfile,
} from "../data";

export type DashboardPreviewState = "normal" | "loading" | "empty" | "error";

export interface DashboardPageProps {
  searchQuery: string;
  onClearSearch: () => void;
  savedIds: ReadonlySet<string>;
  onToggleSave: (noticeId: string) => void;
  completedDeadlineIds?: ReadonlySet<string>;
  studentProfile?: SampleStudentProfile | null;
  onNavigate: (route: AppRouteId) => void;
  onSelectNotice?: (noticeId: string) => void;
  initialPreviewState?: DashboardPreviewState;
  referenceDate?: string;
}

export function DashboardPage({
  searchQuery,
  onClearSearch,
  savedIds,
  onToggleSave,
  completedDeadlineIds,
  studentProfile,
  onNavigate,
  onSelectNotice,
  initialPreviewState = "normal",
  referenceDate,
}: DashboardPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<"all" | NoticeCategory>("all");
  const [previewState, setPreviewState] = useState<DashboardPreviewState>(initialPreviewState);
  const [showSampleProfile, setShowSampleProfile] = useState(true);

  const effectiveProfile = studentProfile ?? SAMPLE_STUDENT_PROFILE;

  const sampleNotices = useMemo(() => getSampleNotices(referenceDate), [referenceDate]);
  const activeNotices = useMemo(
    () => (previewState === "empty" ? [] : sampleNotices),
    [previewState, sampleNotices],
  );

  const stats = useMemo(
    () => calculateDashboardStats(activeNotices, savedIds, referenceDate, completedDeadlineIds),
    [activeNotices, savedIds, referenceDate, completedDeadlineIds],
  );

  const sampleDeadlines = useMemo(
    () =>
      selectUpcomingDeadlines(activeNotices, referenceDate, {
        includeUndated: true,
        completedDeadlineIds,
      }),
    [activeNotices, referenceDate, completedDeadlineIds],
  );

  const deadlineStateByNoticeId = useMemo(() => {
    const map = new Map<string, (typeof sampleDeadlines)[number]>();
    for (const item of buildNoticeDeadlines(activeNotices, referenceDate, completedDeadlineIds)) {
      map.set(item.record.noticeId, item);
    }
    return map;
  }, [activeNotices, referenceDate, completedDeadlineIds]);

  const filteredNotices = useMemo(
    () => querySampleNotices(activeNotices, { query: searchQuery, category: selectedCategory }),
    [activeNotices, searchQuery, selectedCategory],
  );

  const recommendedMatches = useMemo(
    () =>
      selectRecommendedNotices(
        activeNotices,
        showSampleProfile ? effectiveProfile : null,
        referenceDate,
      ),
    [activeNotices, showSampleProfile, effectiveProfile, referenceDate],
  );

  const resetFilters = () => {
    setSelectedCategory("all");
    setPreviewState("normal");
    onClearSearch();
  };

  return (
    <div className="space-y-6">
      {/* Demo Context & State Preview Strip */}
      <StatusIndicator
        tone="ocean"
        label="Demo Workspace — Sample campus notices (not Gemini-extracted)."
        action={
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Preview UI state">
            {(["normal", "loading", "empty", "error"] as const).map((stateOption) => (
              <button
                key={stateOption}
                type="button"
                onClick={() => setPreviewState(stateOption)}
                aria-pressed={previewState === stateOption}
                className={[
                  "rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors",
                  "focus-visible:outline-2 focus-visible:outline-lemon",
                  previewState === stateOption
                    ? "bg-lemon font-semibold text-navy"
                    : "bg-navy text-ice hover:bg-navy-deep",
                ].join(" ")}
              >
                {stateOption === "normal" ? "Sample Data" : stateOption}
              </button>
            ))}
          </div>
        }
      />

      {/* A. Welcome Section (Primary Dark Surface) */}
      <Card tone="dark" className="border-l-4 border-l-lemon p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold tracking-wider text-glacier uppercase">
              Your campus, decoded. Your opportunities, discovered.
            </p>
            <h2 className="text-xl font-bold tracking-tight text-pure-white sm:text-2xl">
              Welcome to NoticeLens AI
            </h2>
            <p className="text-sm leading-relaxed text-muted-ice">
              Turn scattered PDFs, event posters, and campus circulars into structured deadlines,
              clear eligibility summaries, and source-grounded answers you can verify.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Button
              variant="primary"
              size="lg"
              leftIcon={<UploadCloud className="h-4.5 w-4.5" aria-hidden="true" />}
              onClick={() => onNavigate("upload")}
            >
              Upload Notice
            </Button>
            <Button
              variant="outlineDark"
              size="lg"
              leftIcon={<Compass className="h-4.5 w-4.5" aria-hidden="true" />}
              onClick={() => onNavigate("discover")}
            >
              Browse Sample Notices
            </Button>
          </div>
        </div>
      </Card>

      {/* B. Overview KPI Cards */}
      <section aria-labelledby="kpi-heading">
        <h2 id="kpi-heading" className="sr-only">
          Campus overview metrics
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card tone="light" className="flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-navy-ocean">Total notices</span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-glacier text-navy">
                <FileText className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-navy tabular-nums">
              {stats.totalNotices}
            </p>
            <p className="mt-1 text-xs text-navy-ocean">Curated sample campus records</p>
          </Card>

          <Card tone="light" className="flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-navy-ocean">Upcoming deadlines</span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-lemon text-navy">
                <CalendarClock className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-navy tabular-nums">
              {stats.upcomingDeadlines}
            </p>
            <p className="mt-1 text-xs text-navy-ocean">Active dated items tracked</p>
          </Card>

          <Card tone="light" className="flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-navy-ocean">Saved opportunities</span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-glacier bg-ice text-navy">
                <Bookmark className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-navy tabular-nums">
              {stats.savedOpportunities}
            </p>
            <p className="mt-1 text-xs text-navy-ocean">Demo session preview list</p>
          </Card>

          <Card tone="light" className="flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-navy-ocean">New opportunities</span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy text-glacier">
                <TrendingUp className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-navy tabular-nums">
              {stats.newOpportunities}
            </p>
            <p className="mt-1 text-xs text-navy-ocean">Highlighted in sample feed</p>
          </Card>
        </div>
      </section>

      {/* Loading & Error Preview States */}
      {previewState === "loading" && (
        <section aria-label="Loading dashboard notices">
          <LoadingState label="Loading sample campus notices and deadlines..." cards={3} />
        </section>
      )}

      {previewState === "error" && (
        <Card role="alert" className="border-red-300 bg-red-50">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-red-950">
                  Unable to load campus notices (Error state preview)
                </h3>
                <p className="mt-1 text-sm text-red-900">
                  If live data fails to load, you can retry the request or switch back to sample
                  demo notices.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => setPreviewState("normal")}
              className="border-red-300 bg-pure-white text-red-950 hover:bg-red-100"
            >
              Restore Sample View
            </Button>
          </div>
        </Card>
      )}

      {/* Main Content Grid (C. Upcoming Deadlines + D. Recent Campus Notices) */}
      {previewState !== "loading" && previewState !== "error" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* D. Recent Campus Notices */}
          <section aria-labelledby="recent-notices-heading" className="space-y-4 xl:col-span-8">
            <SectionHeader
              headingId="recent-notices-heading"
              surface="dark"
              title="Recent Campus Notices"
              description="Structured sample previews with clear registration deadlines and eligibility."
              badge={<Badge tone="glacier">Sample Data</Badge>}
            />

            <CategoryFilterBar
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />

            {filteredNotices.length === 0 ? (
              <EmptyState
                title="No matching sample notices"
                description={
                  searchQuery.trim()
                    ? `No sample notices matched "${searchQuery.trim()}" under the current filter.`
                    : "No sample notices are available in this view."
                }
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={resetFilters}
                  >
                    Reset filters
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredNotices.map((notice) => {
                  const isSaved = savedIds.has(notice.noticeId);
                  const deadlineInfo = deadlineStateByNoticeId.get(notice.noticeId);
                  const { extracted } = notice;

                  return (
                    <Card key={notice.noticeId} tone="light" hoverable className="flex h-full flex-col">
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
                          onClick={() => onToggleSave(notice.noticeId)}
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

                      {extracted.uncertainties.length > 0 && (
                        <p className="mt-2.5 rounded-md border border-glacier bg-ice px-2.5 py-1.5 text-xs text-navy">
                          <strong className="font-semibold">Note:</strong>{" "}
                          {extracted.uncertainties.join(" ")}
                        </p>
                      )}

                      <div className="mt-auto space-y-2 border-t border-glacier/50 pt-3.5 text-xs">
                        <div className="flex items-center justify-between gap-3">
                          <span className="flex items-center gap-1.5 text-navy-ocean">
                            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Event date</span>
                          </span>
                          <span className="font-medium text-navy tabular-nums">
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
                          onClick={() => onToggleSave(notice.noticeId)}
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

          {/* C. Upcoming Deadlines */}
          <aside aria-labelledby="upcoming-deadlines-heading" className="space-y-4 xl:col-span-4">
            <SectionHeader
              headingId="upcoming-deadlines-heading"
              surface="dark"
              title="Upcoming Deadlines"
              description="Calendar buckets computed without timezone drift."
              action={
                <Button
                  variant="outlineDark"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => onNavigate("deadlines")}
                >
                  Open Tracker
                </Button>
              }
            />

            {sampleDeadlines.length === 0 ? (
              <EmptyState
                title={
                  activeNotices.length === 0
                    ? "No sample deadlines"
                    : "All deadlines marked complete"
                }
                description={
                  activeNotices.length === 0
                    ? "Deadlines extracted from uploaded or sample notices will appear here."
                    : "All tracked deadlines in this session are marked complete. Open Deadline Tracker to review or reopen them."
                }
                action={
                  activeNotices.length > 0 ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onNavigate("deadlines")}
                    >
                      Open Deadline Tracker
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <Card tone="light" padding="none" className="overflow-hidden">
                <ul className="divide-y divide-glacier/50">
                  {sampleDeadlines.map((item) => (
                    <li
                      key={item.record.deadlineId}
                      className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5"
                    >
                      <div className="min-w-0 space-y-1">
                        {onSelectNotice ? (
                          <button
                            type="button"
                            onClick={() => onSelectNotice(item.record.noticeId)}
                            className="text-left text-sm font-semibold leading-snug text-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
                          >
                            {item.noticeTitle}
                          </button>
                        ) : (
                          <p className="text-sm font-semibold leading-snug text-navy">
                            {item.noticeTitle}
                          </p>
                        )}
                        <p className="truncate text-xs text-navy-ocean">
                          {item.organizer} · {item.record.label}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="text-xs font-semibold text-navy tabular-nums">
                          {item.record.date ? formatDisplayDate(item.record.date) : "Undated"}
                        </span>
                        <DeadlineStateBadge state={item.displayState} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </aside>
        </div>
      )}

      {/* E. Recommended Opportunities */}
      {previewState !== "loading" && previewState !== "error" && (
        <section aria-labelledby="recommended-heading" className="space-y-4">
          <SectionHeader
            headingId="recommended-heading"
            surface="dark"
            title="Recommended Opportunities"
            description="Optional explainable matching based strictly on stated profile interests and notice eligibility."
            badge={<Badge tone="lemon">Sample Profile Match</Badge>}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outlineDark"
                  size="sm"
                  onClick={() => onNavigate("profile")}
                >
                  Edit Preferences
                </Button>
                <Button
                  variant="outlineDark"
                  size="sm"
                  leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => setShowSampleProfile((prev) => !prev)}
                >
                  {showSampleProfile ? "Hide sample profile" : "Preview sample profile"}
                </Button>
              </div>
            }
          />

          {recommendedMatches.length === 0 ? (
            <EmptyState
              title={
                previewState === "empty"
                  ? "No sample recommendations"
                  : !showSampleProfile
                    ? "No profile preferences active"
                    : "No matching recommendations"
              }
              description={
                previewState === "empty"
                  ? "Restore Sample Data to preview explainable opportunity matching against sample notices."
                  : !showSampleProfile
                    ? "Personalization is optional and transparent. Enable sample profile preferences or configure your course and interests in Profile to see match reasons."
                    : "Update your profile interests, major, or study year to see matching campus notices."
              }
              action={
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setPreviewState("normal");
                      setShowSampleProfile(true);
                    }}
                  >
                    {previewState === "empty" ? "Restore Sample View" : "Enable Sample Profile Preview"}
                  </Button>
                  {previewState !== "empty" && (
                    <Button variant="outline" size="sm" onClick={() => onNavigate("profile")}>
                      Open Profile Preferences
                    </Button>
                  )}
                </div>
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg border border-glacier/35 bg-navy-ocean px-4 py-2.5 text-xs text-ice">
                <span className="font-semibold text-glacier">Session profile context:</span>{" "}
                {effectiveProfile.major.trim() || "No major set"} · Year {effectiveProfile.studyYear}{" "}
                · Interests:{" "}
                <span className="font-semibold text-pure-white">
                  {effectiveProfile.interests.length > 0
                    ? effectiveProfile.interests.join(", ")
                    : "None selected"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {recommendedMatches.map(({ notice, explanation }) => {
                  const isSaved = savedIds.has(notice.noticeId);
                  const { extracted } = notice;

                  return (
                    <Card key={notice.noticeId} tone="light" hoverable className="flex h-full flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <CategoryBadge category={extracted.category} />
                          <Badge tone="lemon">Sample Match</Badge>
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
                          onClick={() => onToggleSave(notice.noticeId)}
                        >
                          <Bookmark
                            className={["h-4 w-4", isSaved ? "fill-current" : ""].join(" ")}
                            aria-hidden="true"
                          />
                        </IconButton>
                      </div>

                      <h3 className="mt-3 text-base font-semibold leading-snug text-navy">
                        {extracted.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-navy-ocean">
                        {extracted.organizer ?? "Organizer not specified"}
                      </p>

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

                      <p className="mt-3 flex items-start gap-2 text-xs text-navy-ocean">
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy"
                          aria-hidden="true"
                        />
                        <span>
                          <strong className="font-semibold text-navy">Why this matches:</strong>{" "}
                          {explanation}
                        </span>
                      </p>

                      <p className="mt-3 text-xs text-navy-ocean tabular-nums">
                        Deadline:{" "}
                        <strong className="font-semibold text-navy">
                          {formatDisplayDate(extracted.registrationDeadline)}
                        </strong>
                      </p>

                      <CardFooter className="mt-3">
                        <Button
                          variant={isSaved ? "primary" : "outline"}
                          size="sm"
                          onClick={() => onToggleSave(notice.noticeId)}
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
            </div>
          )}
        </section>
      )}
    </div>
  );
}
