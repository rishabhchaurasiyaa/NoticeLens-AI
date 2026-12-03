import {
  DeadlineRecordSchema,
  IsoTimestampSchema,
  NoticeExtractedSchema,
  NoticeSourceSchema,
  NoticeStatusSchema,
  NoticeVisibilitySchema,
  SavedNoticeSchema,
} from "@noticelens/shared";
import { describe, expect, it } from "vitest";
import {
  SAMPLE_STUDENT_PROFILE,
  SampleNoticeSchema,
  buildNoticeDeadlines,
  calculateDashboardStats,
  countSavedNotices,
  filterSampleNoticesByCategory,
  findSampleNoticeById,
  formatDisplayDate,
  getDefaultSavedNoticeIds,
  getSampleNotices,
  getSampleSavedRecords,
  querySampleNotices,
  searchSampleNotices,
  selectRecommendedNotices,
  selectUpcomingDeadlines,
} from "./index";

describe("Phase 1.2 sample notice dataset integrity", () => {
  const referenceDate = "2026-12-03";
  const notices = getSampleNotices(referenceDate);

  it("contains at least six realistic records across university categories passing all shared schemas", () => {
    expect(notices.length).toBeGreaterThanOrEqual(6);

    const categories = new Set(notices.map((n) => n.extracted.category));
    expect(categories).toEqual(
      new Set(["hackathon", "internship", "workshop", "scholarship", "competition", "academic"]),
    );

    for (const notice of notices) {
      expect(SampleNoticeSchema.safeParse(notice).success).toBe(true);
      expect(NoticeVisibilitySchema.parse(notice.visibility)).toBe("public_demo");
      expect(NoticeStatusSchema.parse(notice.status)).toBe("ready");
      expect(NoticeSourceSchema.safeParse(notice.source).success).toBe(true);
      expect(NoticeExtractedSchema.safeParse(notice.extracted).success).toBe(true);
      expect(IsoTimestampSchema.safeParse(notice.createdAt).success).toBe(true);
      expect(IsoTimestampSchema.safeParse(notice.updatedAt).success).toBe(true);

      // Must clearly denote non-Gemini sample/demo origin and avoid invented registration links
      expect(notice.ai).toBeNull();
      expect(notice.isSample).toBe(true);
      expect(notice.originLabel).toBe("Sample Demo");
      expect(notice.extracted.sourceLinks).toEqual([]);
      expect(notice.extracted.contactDetails).toEqual([]);
      expect(notice.extracted.evidenceSnippets.length).toBeGreaterThan(0);
    }
  });

  it("enforces unique stable IDs and read-only immutability", () => {
    const secondFetch = getSampleNotices(referenceDate);
    expect(notices.map((n) => n.noticeId)).toEqual(secondFetch.map((n) => n.noticeId));

    const uniqueIds = new Set(notices.map((n) => n.noticeId));
    expect(uniqueIds.size).toBe(notices.length);

    const sampleNotice = findSampleNoticeById(notices, "sample_ntc_01");
    expect(sampleNotice?.extracted.title).toBe("Campus Innovation Challenge 2026");
    expect(findSampleNoticeById(notices, "  sample_ntc_04  ")?.extracted.category).toBe(
      "scholarship",
    );
    expect(findSampleNoticeById(notices, "")).toBeUndefined();
    expect(findSampleNoticeById(notices, "nonexistent")).toBeUndefined();

    const firstNotice = notices[0];
    expect(firstNotice).toBeDefined();
    expect(Object.isFrozen(notices)).toBe(true);
    expect(Object.isFrozen(firstNotice)).toBe(true);
    expect(Object.isFrozen(firstNotice?.extracted)).toBe(true);
    expect(Object.isFrozen(firstNotice?.extracted.eligibility)).toBe(true);
  });

  it("preserves null for missing dates and rejects malformed referenceDate values", () => {
    const capstone = findSampleNoticeById(notices, "sample_ntc_06");
    const scholarship = findSampleNoticeById(notices, "sample_ntc_04");

    expect(capstone?.extracted.registrationDeadline).toBeNull();
    expect(capstone?.extracted.eventEnd).toBeNull();
    expect(scholarship?.extracted.eventStart).toBeNull();

    // Missing dates must never default to today's date or referenceDate
    expect(formatDisplayDate(null)).toBe("Not specified in notice");
    expect(formatDisplayDate(undefined)).toBe("Not specified in notice");
    expect(formatDisplayDate("invalid-date")).toBe("Not specified in notice");
    expect(formatDisplayDate("2026-12-03")).toBe("Dec 3, 2026");
    expect(formatDisplayDate("2026-12-03T18:30:00+05:30")).toBe("Dec 3, 2026");

    expect(() => getSampleNotices("2026-02-30")).toThrow(RangeError);
  });
});

describe("Phase 1.2 centralized search, filtering, KPI, and deadline utilities", () => {
  const referenceDate = "2026-12-03";
  const notices = getSampleNotices(referenceDate);

  it("searches accurately by title, organizer, and summary and supports empty/reset queries", () => {
    expect(searchSampleNotices(notices, "hackathon")).toHaveLength(1);
    expect(searchSampleNotices(notices, "hackathon")[0]?.noticeId).toBe("sample_ntc_01");

    expect(searchSampleNotices(notices, "ACM Student Chapter")).toHaveLength(1);
    expect(searchSampleNotices(notices, "ACM Student Chapter")[0]?.noticeId).toBe("sample_ntc_03");

    expect(searchSampleNotices(notices, "  tuition assistance  ")).toHaveLength(1);
    expect(searchSampleNotices(notices, "tuition assistance")[0]?.noticeId).toBe("sample_ntc_04");

    expect(searchSampleNotices(notices, "   ")).toHaveLength(notices.length);
    expect(searchSampleNotices(notices, "nonexistent-topic-xyz")).toEqual([]);
  });

  it("filters by category and combined search query, resetting back to full dataset", () => {
    const workshops = filterSampleNoticesByCategory(notices, "workshop");
    expect(workshops).toHaveLength(1);
    expect(workshops[0]?.noticeId).toBe("sample_ntc_03");

    expect(filterSampleNoticesByCategory(notices, "all")).toHaveLength(notices.length);
    expect(filterSampleNoticesByCategory(notices, "event")).toEqual([]);

    const narrowed = querySampleNotices(notices, {
      category: "internship",
      query: "cloud",
    });
    expect(narrowed).toHaveLength(1);
    expect(narrowed[0]?.noticeId).toBe("sample_ntc_02");

    const mismatch = querySampleNotices(notices, {
      category: "scholarship",
      query: "robotics",
    });
    expect(mismatch).toEqual([]);

    // Reset state (all + empty query) restores all notices
    expect(querySampleNotices(notices, { category: "all", query: "" })).toHaveLength(notices.length);
  });

  it("classifies deadlines chronologically, excludes past by default, and tracks undated entries explicitly", () => {
    const allDeadlines = buildNoticeDeadlines(notices, referenceDate);
    expect(allDeadlines).toHaveLength(notices.length);

    for (const item of allDeadlines) {
      expect(DeadlineRecordSchema.safeParse(item.record).success).toBe(true);
      expect(item.record.status).toBe("active");
    }

    // Due soon (<=7d): +2d (sample_ntc_02) and +4d (sample_ntc_01)
    expect(allDeadlines[0]?.record.noticeId).toBe("sample_ntc_02");
    expect(allDeadlines[0]?.displayState).toBe("due_soon");
    expect(allDeadlines[1]?.record.noticeId).toBe("sample_ntc_01");
    expect(allDeadlines[1]?.displayState).toBe("due_soon");

    // Undated sorts last with unknown precision and undated displayState
    const last = allDeadlines[allDeadlines.length - 1];
    expect(last?.record.noticeId).toBe("sample_ntc_06");
    expect(last?.record.date).toBeNull();
    expect(last?.record.datePrecision).toBe("unknown");
    expect(last?.displayState).toBe("undated");

    // selectUpcomingDeadlines excludes undated by default (5 dated active deadlines)
    const datedUpcoming = selectUpcomingDeadlines(notices, referenceDate);
    expect(datedUpcoming).toHaveLength(5);
    expect(datedUpcoming.every((d) => d.record.date !== null)).toBe(true);

    // Moving referenceDate forward causes earlier generated deadlines to become past dynamically
    const laterDeadlines = buildNoticeDeadlines(notices, "2026-12-10");
    const internshipLater = laterDeadlines.find((d) => d.record.noticeId === "sample_ntc_02");
    expect(internshipLater?.displayState).toBe("past");
    expect(internshipLater?.record.status).toBe("active");
    expect(
      selectUpcomingDeadlines(notices, "2026-12-10").some(
        (d) => d.record.noticeId === "sample_ntc_02",
      ),
    ).toBe(false);
  });

  it("synchronizes saved counts, SavedNotice validation, and Dashboard statistics", () => {
    const defaultSaved = getDefaultSavedNoticeIds(notices);
    expect(defaultSaved).toEqual(new Set(["sample_ntc_01", "sample_ntc_02"]));

    const savedRecords = getSampleSavedRecords(notices, defaultSaved, referenceDate);
    expect(savedRecords).toHaveLength(2);
    for (const saved of savedRecords) {
      expect(SavedNoticeSchema.safeParse(saved).success).toBe(true);
    }

    // Stale/unrecognized IDs must not inflate saved count
    const savedWithStaleId = new Set(["sample_ntc_01", "sample_ntc_04", "deleted_notice_id"]);
    expect(countSavedNotices(notices, savedWithStaleId)).toBe(2);

    const stats = calculateDashboardStats(notices, savedWithStaleId, referenceDate);
    expect(stats).toEqual({
      totalNotices: 6,
      dueSoonDeadlines: 2,
      upcomingDeadlines: 5,
      pastDeadlines: 0,
      undatedDeadlines: 1,
      savedOpportunities: 2,
      newOpportunities: 3,
    });

    const emptyStats = calculateDashboardStats([], savedWithStaleId, referenceDate);
    expect(emptyStats).toEqual({
      totalNotices: 0,
      dueSoonDeadlines: 0,
      upcomingDeadlines: 0,
      pastDeadlines: 0,
      undatedDeadlines: 0,
      savedOpportunities: 0,
      newOpportunities: 0,
    });
  });

  it("computes explainable profile recommendations only when valid profile preferences are provided", () => {
    const defaultMatches = selectRecommendedNotices(notices, SAMPLE_STUDENT_PROFILE, referenceDate);
    expect(defaultMatches.map((m) => m.notice.noticeId)).toEqual([
      "sample_ntc_01",
      "sample_ntc_02",
      "sample_ntc_03",
    ]);
    expect(defaultMatches[1]?.explanation).toContain("Computer Science and Engineering");

    // No profile or empty preferences -> zero matches (never invent personalized matches)
    expect(selectRecommendedNotices(notices, null, referenceDate)).toEqual([]);
    expect(
      selectRecommendedNotices(
        notices,
        { displayName: "Guest", major: "", studyYear: 1, interests: [] },
        referenceDate,
      ),
    ).toEqual([]);

    // Year 2 student does NOT match final-year academic circular even with academic interest;
    // Year 4 student DOES match it dynamically
    const year2Academic = selectRecommendedNotices(
      notices,
      { displayName: "Demo", major: "CSE", studyYear: 2, interests: ["academic"] },
      referenceDate,
    );
    expect(year2Academic).toEqual([]);

    const finalYearAcademic = selectRecommendedNotices(
      notices,
      { displayName: "Senior", major: "CSE", studyYear: 4, interests: ["academic"] },
      referenceDate,
    );
    expect(finalYearAcademic.map((m) => m.notice.noticeId)).toEqual(["sample_ntc_06"]);
  });
});
