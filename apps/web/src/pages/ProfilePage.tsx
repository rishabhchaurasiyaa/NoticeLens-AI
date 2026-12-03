import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Compass,
  LayoutDashboard,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserRound,
} from "lucide-react";
import { CategoryBadge } from "../components/dashboard/CategoryAndDeadlineBadges";
import {
  Badge,
  Button,
  Card,
  CardFooter,
  EmptyState,
  IconButton,
  Input,
  SectionHeader,
  StatusIndicator,
} from "../components/ui";
import {
  PROFILE_INTEREST_OPTIONS,
  PROFILE_STUDY_YEAR_OPTIONS,
  SAMPLE_STUDENT_PROFILE,
  formatDisplayDate,
  getDefaultSavedNoticeIds,
  getSampleNotices,
  selectRecommendedNotices,
  toggleProfileInterest,
  type SampleNoticeItem,
  type SampleStudentProfile,
} from "../data";

export interface ProfilePageProps {
  profile?: SampleStudentProfile;
  notices?: readonly SampleNoticeItem[];
  savedIds?: ReadonlySet<string>;
  onUpdateProfile?: (nextProfile: SampleStudentProfile) => void;
  onResetProfile?: () => void;
  onToggleSave?: (noticeId: string) => void;
  onSelectNotice?: (noticeId: string) => void;
  onReturnDashboard?: () => void;
  onNavigateToDiscover?: () => void;
  referenceDate?: string;
}

const MAJOR_PRESETS: readonly string[] = [
  "Computer Science and Engineering",
  "Engineering",
  "Science & Technology",
];

export function ProfilePage({
  profile,
  notices,
  savedIds,
  onUpdateProfile,
  onResetProfile,
  onToggleSave,
  onSelectNotice,
  onReturnDashboard,
  onNavigateToDiscover,
  referenceDate,
}: ProfilePageProps) {
  const sampleNotices = useMemo(
    () => notices ?? getSampleNotices(referenceDate),
    [notices, referenceDate],
  );
  const [localProfile, setLocalProfile] = useState<SampleStudentProfile>(SAMPLE_STUDENT_PROFILE);
  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(() =>
    getDefaultSavedNoticeIds(sampleNotices),
  );

  const effectiveProfile = profile ?? localProfile;
  const effectiveSavedIds = savedIds ?? localSavedIds;

  const commitProfile = (nextProfile: SampleStudentProfile) => {
    if (onUpdateProfile) {
      onUpdateProfile(nextProfile);
      return;
    }
    setLocalProfile(nextProfile);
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

  const handleReset = () => {
    if (onResetProfile) {
      onResetProfile();
      return;
    }
    setLocalProfile(SAMPLE_STUDENT_PROFILE);
  };

  const handleClearPreferences = () => {
    commitProfile({
      displayName: effectiveProfile.displayName,
      major: "",
      studyYear: 1,
      interests: [],
    });
  };

  const displayNameError =
    effectiveProfile.displayName.trim().length > 80
      ? "Display name must be 80 characters or fewer."
      : undefined;

  const normalizedSelectedInterests = useMemo(
    () => new Set(effectiveProfile.interests.map((item) => item.trim().toLowerCase())),
    [effectiveProfile.interests],
  );

  const recommendedMatches = useMemo(
    () => selectRecommendedNotices(sampleNotices, effectiveProfile, referenceDate),
    [sampleNotices, effectiveProfile, referenceDate],
  );

  const hasActivePreferences =
    effectiveProfile.interests.length > 0 || effectiveProfile.major.trim().length > 0;

  return (
    <div className="min-w-0 space-y-6">
      {/* Demo Guest Mode Banner */}
      <StatusIndicator
        tone="ocean"
        label="Demo Guest Mode — Profile preferences stay in local session state only (no user accounts or database persistence)."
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
              <Badge tone="glacier">Demo Guest Mode</Badge>
              <Badge tone="ocean">Opt-In &amp; Transparent</Badge>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-pure-white sm:text-2xl">
              Student Profile &amp; Preferences
            </h2>
            <p className="text-sm leading-relaxed text-muted-ice">
              Customize your course, study year, and campus interests to see how NoticeLens AI
              explains opportunity recommendations without authentication or hidden tracking.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 xl:shrink-0">
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-4 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Active Interests</p>
              <p className="mt-0.5 text-lg font-bold text-glacier tabular-nums">
                {effectiveProfile.interests.length}
              </p>
            </div>
            <div className="rounded-lg border border-glacier/30 bg-navy-ocean px-4 py-2.5">
              <p className="text-[11px] font-medium text-muted-ice uppercase">Sample Matches</p>
              <p className="mt-0.5 text-lg font-bold text-lemon tabular-nums">
                {recommendedMatches.length} of {sampleNotices.length}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Preferences Editor & Privacy Disclosure */}
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12">
        <Card tone="light" className="min-w-0 space-y-5 lg:col-span-8">
          <SectionHeader
            headingId="profile-form-heading"
            surface="light"
            title="Session Profile Settings"
            description="Changes update live recommendations on this screen and Dashboard immediately during this browser session."
            badge={<Badge tone="ice">Editable Demo</Badge>}
          />

          <div className="grid grid-cols-1 gap-4 border-t border-glacier/50 pt-4 sm:grid-cols-2">
            <Input
              id="profile-display-name"
              label="Display name"
              value={effectiveProfile.displayName}
              onChange={(event) =>
                commitProfile({
                  ...effectiveProfile,
                  displayName: event.target.value,
                })
              }
              placeholder="e.g. Demo Student"
              hint="Shown locally in Demo Guest session preview only."
              error={displayNameError}
            />

            <div className="w-full min-w-0 space-y-1.5">
              <label htmlFor="profile-study-year" className="block text-sm font-medium text-navy">
                Study year
              </label>
              <div className="relative w-full leading-none">
                <select
                  id="profile-study-year"
                  aria-describedby="profile-study-year-hint"
                  value={effectiveProfile.studyYear}
                  onChange={(event) =>
                    commitProfile({
                      ...effectiveProfile,
                      studyYear: Number(event.target.value) || 1,
                    })
                  }
                  className="h-10 w-full cursor-pointer appearance-none [-webkit-appearance:none] [&::picker-icon]:hidden rounded-lg border border-glacier bg-pure-white bg-none py-[9px] pr-10 pl-3 align-top text-sm leading-5 text-navy transition-colors hover:border-navy-ocean/60 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-navy"
                >
                  {PROFILE_STUDY_YEAR_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-navy-ocean"
                  aria-hidden="true"
                />
              </div>
              <p id="profile-study-year-hint" className="text-xs text-navy-ocean">
                Year 4+ unlocks final-year academic circulars automatically.
              </p>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Input
                id="profile-major"
                label="Course / major"
                value={effectiveProfile.major}
                onChange={(event) =>
                  commitProfile({
                    ...effectiveProfile,
                    major: event.target.value,
                  })
                }
                placeholder="e.g. Computer Science and Engineering"
                hint="Matched against notice eligibility keywords when interests are selected."
              />

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-navy-ocean">Quick fill:</span>
                {MAJOR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      commitProfile({
                        ...effectiveProfile,
                        major: preset,
                      })
                    }
                    className="rounded-md border border-glacier bg-ice px-2.5 py-1 text-[11px] font-medium text-navy transition-colors hover:bg-glacier focus-visible:outline-2 focus-visible:outline-navy"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Opportunity Interest Selector */}
          <div className="space-y-2.5 border-t border-glacier/50 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-navy uppercase">
                Opportunity interests
              </span>
              <span className="text-xs text-navy-ocean tabular-nums">
                {effectiveProfile.interests.length} selected
              </span>
            </div>

            <div
              role="group"
              aria-label="Select campus opportunity interests"
              className="flex flex-wrap gap-2"
            >
              {PROFILE_INTEREST_OPTIONS.map((option) => {
                const isSelected = normalizedSelectedInterests.has(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => commitProfile(toggleProfileInterest(effectiveProfile, option.id))}
                    className={[
                      "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
                      isSelected
                        ? "border-[#D8CA3E] bg-lemon font-semibold text-navy"
                        : "border-glacier bg-ice text-navy-ocean hover:bg-glacier/40 hover:text-navy",
                    ].join(" ")}
                  >
                    {isSelected && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Controls Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-glacier/50 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={handleReset}
              >
                Reset to Sample Default
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={handleClearPreferences}
                disabled={!hasActivePreferences && effectiveProfile.studyYear === 1}
              >
                Clear Preferences
              </Button>
            </div>

            {onReturnDashboard && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={onReturnDashboard}
              >
                View Matches on Dashboard
              </Button>
            )}
          </div>
        </Card>

        {/* Transparent Matching Rationale */}
        <Card tone="dark" className="min-w-0 space-y-4 lg:col-span-4">
          <div className="flex items-center gap-2.5 border-b border-navy-ocean pb-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-ocean text-glacier">
              <UserRound className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-pure-white">Why We Ask for Preferences</h3>
              <p className="text-xs text-muted-ice">Demo Guest Mode</p>
            </div>
          </div>

          <ul className="space-y-3 text-xs leading-relaxed text-muted-ice">
            <li className="flex items-start gap-2">
              <SlidersHorizontal
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lemon"
                aria-hidden="true"
              />
              <span>
                <strong className="text-pure-white">Explainable filters only:</strong> Every
                matched card prints a transparent &ldquo;Why this matches&rdquo; reason.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-glacier"
                aria-hidden="true"
              />
              <span>
                <strong className="text-pure-white">Privacy &amp; no persistence:</strong> No user
                authentication, passwords, or database writes occur in this phase. Reloading the
                tab resets to default demo values.
              </span>
            </li>
          </ul>

          <div className="rounded-lg border border-glacier/30 bg-navy-ocean p-3 text-xs">
            <p className="font-semibold text-glacier">Active Session Context</p>
            <p className="mt-1 wrap-break-word text-ice">
              {effectiveProfile.displayName.trim() || "Demo Guest"} ·{" "}
              {effectiveProfile.major.trim() || "No major set"} · Year {effectiveProfile.studyYear}
            </p>
            <p className="mt-1 text-muted-ice">
              Interests:{" "}
              {effectiveProfile.interests.length > 0
                ? effectiveProfile.interests.join(", ")
                : "None selected"}
            </p>
          </div>
        </Card>
      </div>

      {/* Live Recommendation Preview */}
      <section aria-labelledby="profile-recommendations-heading" className="min-w-0 space-y-4">
        <SectionHeader
          headingId="profile-recommendations-heading"
          surface="dark"
          title={`Live Recommendation Preview (${recommendedMatches.length})`}
          description="Updates dynamically via selectRecommendedNotices whenever your session profile interests, major, or study year change."
          badge={<Badge tone="lemon">Explainable Matches</Badge>}
        />

        {recommendedMatches.length === 0 ? (
          <EmptyState
            icon={<SlidersHorizontal className="h-5 w-5" aria-hidden="true" />}
            title="No matching sample recommendations"
            description={
              effectiveProfile.interests.length === 0
                ? "Select at least one campus opportunity interest above or reset to default preferences to preview explainable matching."
                : "No curated sample notice matches this combination of interests and study year (note: academic capstone circulars target Year 4+)."
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <Button variant="primary" size="sm" onClick={handleReset}>
                  Reset to Sample Default
                </Button>
                {onNavigateToDiscover && (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
                    onClick={onNavigateToDiscover}
                  >
                    Browse All Notices
                  </Button>
                )}
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {recommendedMatches.map(({ notice, explanation }) => {
              const isSaved = effectiveSavedIds.has(notice.noticeId);
              const { extracted } = notice;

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
                      <Badge tone="lemon">Profile Match</Badge>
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

                  <h3 className="mt-3 text-base font-semibold leading-snug wrap-break-word text-navy">
                    {extracted.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-navy-ocean">
                    {extracted.organizer ?? "Organizer not specified"}
                  </p>

                  <p className="mt-3 flex items-start gap-2 rounded-lg border border-glacier bg-ice p-3 text-xs text-navy-ocean">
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

                  <CardFooter className="mt-4">
                    <Button
                      variant={isSaved ? "primary" : "outline"}
                      size="sm"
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
