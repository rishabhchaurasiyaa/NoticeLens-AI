import {
  DeadlineRecordSchema,
  SavedActionStatusSchema,
  SavedNoticeSchema,
  classifyDeadlineBucket,
  diffCalendarDays,
  parseNoticeDate,
  resolveDeadlineDisplayState,
  type DeadlineBucket,
  type DeadlineDisplayState,
  type DeadlineRecord,
  type DeadlineStatus,
  type NoticeCategory,
  type NoticeMode,
  type SavedActionStatus,
  type SavedNotice,
} from "@noticelens/shared";
import {
  SAMPLE_DEMO_USER_ID,
  resolveReferenceIsoDate,
  type SampleNoticeItem,
  type SampleStudentProfile,
} from "./sampleNotices";

export const NOTICE_FILTER_CATEGORIES: readonly { id: "all" | NoticeCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "hackathon", label: "Hackathons" },
  { id: "internship", label: "Internships" },
  { id: "workshop", label: "Workshops" },
  { id: "scholarship", label: "Scholarships" },
  { id: "competition", label: "Competitions" },
  { id: "academic", label: "Academic" },
];

export const NOTICE_MODE_LABELS: Record<NoticeMode, string> = {
  in_person: "In person",
  online: "Online",
  hybrid: "Hybrid",
  unknown: "Mode unspecified",
};

export const SAVED_ACTION_STATUS_OPTIONS: readonly {
  readonly value: SavedActionStatus;
  readonly label: string;
}[] = [
  { value: "not_started", label: "Not started" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];

export const SAVED_ACTION_STATUS_LABELS: Record<SavedActionStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};

export interface SampleDeadlineView {
  readonly record: DeadlineRecord;
  readonly noticeTitle: string;
  readonly organizer: string;
  readonly category: NoticeCategory;
  readonly displayState: DeadlineDisplayState;
  readonly bucket: DeadlineBucket;
}

export interface GroupedDeadlines {
  readonly dueSoon: readonly SampleDeadlineView[];
  readonly upcoming: readonly SampleDeadlineView[];
  readonly past: readonly SampleDeadlineView[];
  readonly undated: readonly SampleDeadlineView[];
  readonly completed: readonly SampleDeadlineView[];
}

export interface DeadlineMetadataDisplay {
  readonly dateText: string;
  readonly precisionText: string;
  readonly timezoneText: string;
  readonly relativeText: string;
}

export interface SampleSavedNoticeView {
  readonly record: SavedNotice;
  readonly notice: SampleNoticeItem;
  readonly deadline: SampleDeadlineView;
  readonly actionStatus: SavedActionStatus;
}

export interface SavedActionStatusCounts {
  readonly total: number;
  readonly notStarted: number;
  readonly inProgress: number;
  readonly completed: number;
}

export interface DashboardStats {
  readonly totalNotices: number;
  readonly dueSoonDeadlines: number;
  readonly upcomingDeadlines: number;
  readonly pastDeadlines: number;
  readonly undatedDeadlines: number;
  readonly savedOpportunities: number;
  readonly newOpportunities: number;
}

export interface NoticeQueryOptions {
  readonly query?: string;
  readonly category?: "all" | NoticeCategory;
}

export interface SelectDeadlinesOptions {
  readonly includeUndated?: boolean;
  readonly includePast?: boolean;
  readonly completedDeadlineIds?: ReadonlySet<string>;
}

export interface RecommendedNoticeMatch {
  readonly notice: SampleNoticeItem;
  readonly matchReasons: readonly string[];
  readonly explanation: string;
}

const MONTH_ABBREVIATIONS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const INTEREST_CATEGORY_ALIASES: Readonly<Record<string, NoticeCategory>> = {
  academic: "academic",
  academics: "academic",
  circular: "academic",
  circulars: "academic",
  competition: "competition",
  competitions: "competition",
  event: "event",
  events: "event",
  hackathon: "hackathon",
  hackathons: "hackathon",
  internship: "internship",
  internships: "internship",
  scholarship: "scholarship",
  scholarships: "scholarship",
  workshop: "workshop",
  workshops: "workshop",
};

const MAJOR_KEYWORDS: Readonly<Record<string, readonly string[]>> = {
  "computer science": ["computer science", "cse", "it", "software", "cloud", "computing"],
  engineering: ["engineering", "b.tech", "m.tech", "stem"],
};

/**
 * Formats a byte size cleanly into B, KB, or MB units.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`;
  }
  return `${(kb / 1024).toFixed(2)} MB`;
}

/**
 * Formats a valid ISO 8601 date or datetime for display without local timezone drift.
 * Unknown or missing dates explicitly return `"Not specified in notice"`.
 */
export function formatDisplayDate(dateInput: string | null | undefined): string {
  const parsed = parseNoticeDate(dateInput);
  if (!parsed) {
    return "Not specified in notice";
  }
  const monthName = MONTH_ABBREVIATIONS[parsed.month - 1] ?? String(parsed.month).padStart(2, "0");
  return `${monthName} ${parsed.day}, ${parsed.year}`;
}

/**
 * Finds a curated sample notice by exact trimmed ID.
 */
export function findSampleNoticeById(
  notices: readonly SampleNoticeItem[],
  noticeId: string,
): SampleNoticeItem | undefined {
  const normalizedId = noticeId.trim();
  if (!normalizedId) {
    return undefined;
  }
  return notices.find((notice) => notice.noticeId === normalizedId);
}

/**
 * Filters sample notices by keyword against title, organizer, and summary.
 */
export function searchSampleNotices(
  notices: readonly SampleNoticeItem[],
  query: string,
): SampleNoticeItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    return [...notices];
  }

  return notices.filter((notice) => {
    const searchableFields = [
      notice.extracted.title,
      notice.extracted.organizer ?? "",
      notice.extracted.summary,
    ];
    return searchableFields.some((field) => field.toLowerCase().includes(normalizedQuery));
  });
}

/**
 * Filters sample notices by canonical category or `"all"`.
 */
export function filterSampleNoticesByCategory(
  notices: readonly SampleNoticeItem[],
  category: "all" | NoticeCategory,
): SampleNoticeItem[] {
  if (category === "all") {
    return [...notices];
  }
  return notices.filter((notice) => notice.extracted.category === category);
}

/**
 * Applies both category filtering and keyword search consistently.
 */
export function querySampleNotices(
  notices: readonly SampleNoticeItem[],
  options: NoticeQueryOptions = {},
): SampleNoticeItem[] {
  const { query = "", category = "all" } = options;
  const byCategory = filterSampleNoticesByCategory(notices, category);
  return searchSampleNotices(byCategory, query);
}

/**
 * Returns the canonical demo deadline ID for a notice record.
 */
export function getSampleDeadlineId(noticeId: string): string {
  return `sample_ddl_${noticeId}`;
}

/**
 * Validates and resolves a notice's saved action status, defaulting safely to `"not_started"`.
 */
export function resolveSavedActionStatus(
  noticeId: string,
  actionStatusById?: Readonly<Record<string, unknown>>,
): SavedActionStatus {
  const rawStatus = actionStatusById?.[noticeId];
  const parsed = SavedActionStatusSchema.safeParse(rawStatus);
  return parsed.success ? parsed.data : "not_started";
}

/**
 * Produces a new session action-status map when updating a saved notice status with valid inputs.
 */
export function updateSavedActionStatusMap(
  currentMap: Readonly<Record<string, SavedActionStatus>>,
  noticeId: string,
  nextStatus: SavedActionStatus,
): Record<string, SavedActionStatus> {
  const normalizedId = noticeId.trim();
  const parsed = SavedActionStatusSchema.safeParse(nextStatus);
  if (!normalizedId || !parsed.success) {
    return { ...currentMap };
  }
  return {
    ...currentMap,
    [normalizedId]: parsed.data,
  };
}

/**
 * Returns a toggled Set of completed deadline IDs for session tracking.
 */
export function toggleDeadlineCompletionSet(
  currentIds: ReadonlySet<string>,
  deadlineId: string,
): Set<string> {
  const normalizedId = deadlineId.trim();
  const next = new Set(currentIds);
  if (!normalizedId) {
    return next;
  }
  if (next.has(normalizedId)) {
    next.delete(normalizedId);
  } else {
    next.add(normalizedId);
  }
  return next;
}

/**
 * Builds schema-validated SavedNotice view entries synchronized with central savedIds, action statuses, and deadlines.
 */
export function buildSavedNoticeViews(
  notices: readonly SampleNoticeItem[],
  savedIds: ReadonlySet<string>,
  actionStatusById?: Readonly<Record<string, unknown>>,
  referenceDate?: string,
  completedDeadlineIds?: ReadonlySet<string>,
): SampleSavedNoticeView[] {
  const validReferenceDate = resolveReferenceIsoDate(referenceDate);
  const savedAt = `${validReferenceDate}T09:00:00Z`;
  const deadlinesByNoticeId = new Map(
    buildNoticeDeadlines(notices, validReferenceDate, completedDeadlineIds).map((item) => [
      item.record.noticeId,
      item,
    ]),
  );

  const views: SampleSavedNoticeView[] = [];
  for (const notice of notices) {
    if (!savedIds.has(notice.noticeId)) {
      continue;
    }
    const deadline = deadlinesByNoticeId.get(notice.noticeId);
    if (!deadline) {
      continue;
    }
    const actionStatus = resolveSavedActionStatus(notice.noticeId, actionStatusById);
    const record = SavedNoticeSchema.parse({
      userId: SAMPLE_DEMO_USER_ID,
      noticeId: notice.noticeId,
      savedAt,
      actionStatus,
    });
    views.push({
      record,
      notice,
      deadline,
      actionStatus,
    });
  }
  return views;
}

/**
 * Summarizes saved opportunities by session action status.
 */
export function summarizeSavedActionStatuses(
  entries: readonly SampleSavedNoticeView[],
): SavedActionStatusCounts {
  let notStarted = 0;
  let inProgress = 0;
  let completed = 0;

  for (const entry of entries) {
    if (entry.actionStatus === "completed") {
      completed += 1;
    } else if (entry.actionStatus === "in_progress") {
      inProgress += 1;
    } else {
      notStarted += 1;
    }
  }

  return {
    total: entries.length,
    notStarted,
    inProgress,
    completed,
  };
}

/**
 * Formats deadline date, precision, timezone, and calendar offset without calling `new Date()` on date-only strings.
 */
export function formatDeadlineMetadata(
  record: Pick<DeadlineRecord, "date" | "datePrecision" | "timezone">,
  referenceDate?: string,
): DeadlineMetadataDisplay {
  const validReferenceDate = resolveReferenceIsoDate(referenceDate);
  const parsed = parseNoticeDate(record.date);

  if (!parsed) {
    return {
      dateText: "Not specified in notice",
      precisionText: "Date precision: Unknown",
      timezoneText: "Timezone not specified",
      relativeText: "Date not specified",
    };
  }

  const deltaDays = diffCalendarDays(parsed.dateOnly, validReferenceDate);
  const relativeText =
    deltaDays === 0
      ? "Due today"
      : deltaDays === 1
        ? "Due tomorrow"
        : deltaDays > 1
          ? `In ${deltaDays} days`
          : deltaDays === -1
            ? "1 day overdue"
            : `${Math.abs(deltaDays)} days overdue`;

  if (parsed.precision === "day") {
    return {
      dateText: formatDisplayDate(parsed.raw),
      precisionText: "Date only (day precision)",
      timezoneText: record.timezone ? `Timezone: ${record.timezone}` : "No time/timezone specified",
      relativeText,
    };
  }

  const timeMatch = /T(\d{2}:\d{2})/.exec(parsed.raw);
  const formattedTime = timeMatch?.[1] ?? "";
  const dateText = formattedTime
    ? `${formatDisplayDate(parsed.dateOnly)} · ${formattedTime}`
    : formatDisplayDate(parsed.dateOnly);
  const resolvedTz = parsed.timezone ?? record.timezone;
  const timezoneText =
    resolvedTz === "Z"
      ? "Timezone: UTC (Z)"
      : resolvedTz
        ? `Timezone: ${resolvedTz}`
        : "Timezone not specified";

  return {
    dateText,
    precisionText: "Exact date & time",
    timezoneText,
    relativeText,
  };
}

/**
 * Derives schema-validated DeadlineRecord entries and dynamic display states for sample notices.
 */
export function buildNoticeDeadlines(
  notices: readonly SampleNoticeItem[],
  referenceDate?: string,
  completedDeadlineIds?: ReadonlySet<string>,
): SampleDeadlineView[] {
  const validReferenceDate = resolveReferenceIsoDate(referenceDate);
  const createdAt = `${validReferenceDate}T08:00:00Z`;

  const items: SampleDeadlineView[] = notices.map((notice) => {
    const rawDeadline = notice.extracted.registrationDeadline;
    const parsed = parseNoticeDate(rawDeadline);
    const deadlineId = getSampleDeadlineId(notice.noticeId);
    const status: DeadlineStatus = completedDeadlineIds?.has(deadlineId) ? "completed" : "active";

    const record = DeadlineRecordSchema.parse({
      deadlineId,
      userId: SAMPLE_DEMO_USER_ID,
      noticeId: notice.noticeId,
      label: parsed ? "Registration deadline" : "Date not specified",
      date: parsed ? parsed.raw : null,
      datePrecision: parsed ? parsed.precision : "unknown",
      timezone: parsed ? parsed.timezone : null,
      status,
      createdAt,
    });

    const bucket = classifyDeadlineBucket(record.date, validReferenceDate);
    const displayState = resolveDeadlineDisplayState(record, validReferenceDate);

    return {
      record,
      noticeTitle: notice.extracted.title,
      organizer: notice.extracted.organizer ?? "Organizer not specified",
      category: notice.extracted.category,
      displayState,
      bucket,
    };
  });

  return items.sort((a, b) => {
    const parsedA = parseNoticeDate(a.record.date);
    const parsedB = parseNoticeDate(b.record.date);
    if (!parsedA && !parsedB) return 0;
    if (!parsedA) return 1;
    if (!parsedB) return -1;
    return diffCalendarDays(parsedA.dateOnly, parsedB.dateOnly);
  });
}

/**
 * Groups sorted deadlines into Due soon (0-7d), Upcoming (>7d), Past (<0d), Undated (null), and Completed.
 */
export function groupDeadlinesByDisplayState(
  deadlines: readonly SampleDeadlineView[],
): GroupedDeadlines {
  const dueSoon: SampleDeadlineView[] = [];
  const upcoming: SampleDeadlineView[] = [];
  const past: SampleDeadlineView[] = [];
  const undated: SampleDeadlineView[] = [];
  const completed: SampleDeadlineView[] = [];

  for (const item of deadlines) {
    if (item.displayState === "completed") {
      completed.push(item);
    } else if (item.displayState === "due_soon") {
      dueSoon.push(item);
    } else if (item.displayState === "upcoming") {
      upcoming.push(item);
    } else if (item.displayState === "past") {
      past.push(item);
    } else {
      undated.push(item);
    }
  }

  return {
    dueSoon,
    upcoming,
    past,
    undated,
    completed,
  };
}

/**
 * Selects sorted deadlines for the Upcoming Deadlines tracker, excluding past deadlines by default.
 */
export function selectUpcomingDeadlines(
  notices: readonly SampleNoticeItem[],
  referenceDate?: string,
  options: SelectDeadlinesOptions = {},
): SampleDeadlineView[] {
  const { includeUndated = false, includePast = false, completedDeadlineIds } = options;
  const allDeadlines = buildNoticeDeadlines(notices, referenceDate, completedDeadlineIds);

  return allDeadlines.filter((item) => {
    if (item.displayState === "completed") {
      return false;
    }
    if (item.displayState === "past") {
      return includePast;
    }
    if (item.displayState === "undated") {
      return includeUndated;
    }
    return true;
  });
}

/**
 * Counts active saved notices, ignoring unknown IDs outside the provided notice collection.
 */
export function countSavedNotices(
  notices: readonly SampleNoticeItem[],
  savedIds: ReadonlySet<string>,
): number {
  let count = 0;
  for (const notice of notices) {
    if (savedIds.has(notice.noticeId)) {
      count += 1;
    }
  }
  return count;
}

/**
 * Computes synchronized Dashboard KPI counts directly from underlying sample notices and bookmarks.
 */
export function calculateDashboardStats(
  notices: readonly SampleNoticeItem[],
  savedIds: ReadonlySet<string>,
  referenceDate?: string,
  completedDeadlineIds?: ReadonlySet<string>,
): DashboardStats {
  const deadlines = buildNoticeDeadlines(notices, referenceDate, completedDeadlineIds);
  let dueSoonDeadlines = 0;
  let upcomingDeadlines = 0;
  let pastDeadlines = 0;
  let undatedDeadlines = 0;

  for (const item of deadlines) {
    if (item.displayState === "due_soon") {
      dueSoonDeadlines += 1;
      upcomingDeadlines += 1;
    } else if (item.displayState === "upcoming") {
      upcomingDeadlines += 1;
    } else if (item.displayState === "past") {
      pastDeadlines += 1;
    } else if (item.displayState === "undated") {
      undatedDeadlines += 1;
    }
  }

  return {
    totalNotices: notices.length,
    dueSoonDeadlines,
    upcomingDeadlines,
    pastDeadlines,
    undatedDeadlines,
    savedOpportunities: countSavedNotices(notices, savedIds),
    newOpportunities: notices.filter((notice) => notice.isNew).length,
  };
}

export const PROFILE_INTEREST_OPTIONS: readonly {
  readonly id: string;
  readonly label: string;
  readonly category: NoticeCategory;
}[] = [
  { id: "hackathons", label: "Hackathons", category: "hackathon" },
  { id: "internships", label: "Internships", category: "internship" },
  { id: "workshops", label: "Workshops", category: "workshop" },
  { id: "scholarships", label: "Scholarships", category: "scholarship" },
  { id: "competitions", label: "Competitions", category: "competition" },
  { id: "academic", label: "Academic Circulars", category: "academic" },
];

export const PROFILE_STUDY_YEAR_OPTIONS: readonly {
  readonly value: number;
  readonly label: string;
}[] = [
  { value: 1, label: "Year 1 (First year)" },
  { value: 2, label: "Year 2 (Second year)" },
  { value: 3, label: "Year 3 (Third year)" },
  { value: 4, label: "Year 4 (Final year)" },
  { value: 5, label: "Year 5 (Postgraduate)" },
];

/**
 * Normalizes session student profile fields without mutating external inputs.
 */
export function normalizeStudentProfile(profile: SampleStudentProfile): SampleStudentProfile {
  const seen = new Set<string>();
  const normalizedInterests: string[] = [];
  for (const rawInterest of profile.interests) {
    const clean = rawInterest.trim().toLowerCase();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      normalizedInterests.push(clean);
    }
  }

  const parsedYear = Number.isInteger(profile.studyYear)
    ? Math.min(6, Math.max(1, profile.studyYear))
    : 1;

  return {
    displayName: profile.displayName.trim(),
    major: profile.major.trim(),
    studyYear: parsedYear,
    interests: normalizedInterests,
  };
}

/**
 * Returns a toggled SampleStudentProfile for a given campus opportunity interest chip.
 */
export function toggleProfileInterest(
  profile: SampleStudentProfile,
  interestId: string,
): SampleStudentProfile {
  const target = interestId.trim().toLowerCase();
  if (!target) {
    return profile;
  }

  const currentNormalized = normalizeStudentProfile(profile);
  const exists = currentNormalized.interests.includes(target);
  const nextInterests = exists
    ? currentNormalized.interests.filter((item) => item !== target)
    : [...currentNormalized.interests, target];

  return {
    ...currentNormalized,
    interests: nextInterests,
  };
}

function isExcludedByStudyYear(
  eligibilityText: string,
  studyYear: number | undefined,
): boolean {
  if (studyYear === undefined || studyYear >= 4) {
    return false;
  }
  return /\bfinal[-\s]?year\b/i.test(eligibilityText);
}

/**
 * Matches sample notices against explicit student profile interests, major, and study year.
 * Returns no recommendations when no profile is provided or active preferences are empty.
 */
export function selectRecommendedNotices(
  notices: readonly SampleNoticeItem[],
  profile: SampleStudentProfile | null | undefined,
  referenceDate?: string,
): RecommendedNoticeMatch[] {
  if (!profile) {
    return [];
  }

  const normalizedInterests = profile.interests
    .map((interest) => interest.trim().toLowerCase())
    .filter(Boolean);
  const normalizedMajor = profile.major.trim().toLowerCase();

  if (normalizedInterests.length === 0 && normalizedMajor.length === 0) {
    return [];
  }

  const validReferenceDate = resolveReferenceIsoDate(referenceDate);
  const deadlineByNoticeId = new Map(
    buildNoticeDeadlines(notices, validReferenceDate).map((item) => [item.record.noticeId, item]),
  );

  const majorTerms = new Set<string>();
  if (normalizedMajor) {
    for (const [key, aliases] of Object.entries(MAJOR_KEYWORDS)) {
      if (normalizedMajor.includes(key)) {
        for (const alias of aliases) {
          majorTerms.add(alias);
        }
      }
    }
  }

  const matches: RecommendedNoticeMatch[] = [];

  for (const notice of notices) {
    const deadline = deadlineByNoticeId.get(notice.noticeId);
    if (deadline && deadline.displayState === "past") {
      continue;
    }

    const eligibilityJoined = notice.extracted.eligibility.join(" ").toLowerCase();
    if (isExcludedByStudyYear(eligibilityJoined, profile.studyYear)) {
      continue;
    }

    const combinedText = [
      notice.extracted.title,
      notice.extracted.summary,
      eligibilityJoined,
    ]
      .join(" ")
      .toLowerCase();

    const matchedInterests: string[] = [];
    for (const interest of normalizedInterests) {
      const mappedCategory = INTEREST_CATEGORY_ALIASES[interest];
      if (mappedCategory === notice.extracted.category || combinedText.includes(interest)) {
        matchedInterests.push(interest);
      }
    }

    if (matchedInterests.length === 0) {
      continue;
    }

    const reasons: string[] = [
      `Matches profile interest '${matchedInterests[0]}'`,
    ];

    const matchedMajorAlias = Array.from(majorTerms).find((term) =>
      eligibilityJoined.includes(term),
    );
    if (matchedMajorAlias && normalizedMajor) {
      reasons.push(`aligns with stated major '${profile.major}'`);
    }

    matches.push({
      notice,
      matchReasons: reasons,
      explanation: `${reasons.join(" and ")}.`,
    });
  }

  return matches;
}
