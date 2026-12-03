import {
  DeadlineRecordSchema,
  classifyDeadlineBucket,
  diffCalendarDays,
  parseNoticeDate,
  resolveDeadlineDisplayState,
  type DeadlineBucket,
  type DeadlineDisplayState,
  type DeadlineRecord,
  type NoticeCategory,
  type NoticeMode,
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

export interface SampleDeadlineView {
  readonly record: DeadlineRecord;
  readonly noticeTitle: string;
  readonly organizer: string;
  readonly category: NoticeCategory;
  readonly displayState: DeadlineDisplayState;
  readonly bucket: DeadlineBucket;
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
 * Derives schema-validated DeadlineRecord entries and dynamic display states for sample notices.
 */
export function buildNoticeDeadlines(
  notices: readonly SampleNoticeItem[],
  referenceDate?: string,
): SampleDeadlineView[] {
  const validReferenceDate = resolveReferenceIsoDate(referenceDate);
  const createdAt = `${validReferenceDate}T08:00:00Z`;

  const items: SampleDeadlineView[] = notices.map((notice) => {
    const rawDeadline = notice.extracted.registrationDeadline;
    const parsed = parseNoticeDate(rawDeadline);

    const record = DeadlineRecordSchema.parse({
      deadlineId: `sample_ddl_${notice.noticeId}`,
      userId: SAMPLE_DEMO_USER_ID,
      noticeId: notice.noticeId,
      label: parsed ? "Registration deadline" : "Date not specified",
      date: parsed ? parsed.raw : null,
      datePrecision: parsed ? parsed.precision : "unknown",
      timezone: parsed ? parsed.timezone : null,
      status: "active",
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
 * Selects sorted deadlines for the Upcoming Deadlines tracker, excluding past deadlines by default.
 */
export function selectUpcomingDeadlines(
  notices: readonly SampleNoticeItem[],
  referenceDate?: string,
  options: SelectDeadlinesOptions = {},
): SampleDeadlineView[] {
  const { includeUndated = false, includePast = false } = options;
  const allDeadlines = buildNoticeDeadlines(notices, referenceDate);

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
): DashboardStats {
  const deadlines = buildNoticeDeadlines(notices, referenceDate);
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
