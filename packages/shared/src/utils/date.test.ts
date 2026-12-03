import { describe, expect, it } from "vitest";
import {
  classifyDeadlineBucket,
  diffCalendarDays,
  getLocalTodayIsoDate,
  isIsoDateOnly,
  parseNoticeDate,
} from "./date.js";

describe("Date validation and deadline classification", () => {
  const referenceToday = "2026-12-03";

  it("classifies today, tomorrow, and exactly 7 days away as due_soon", () => {
    expect(classifyDeadlineBucket("2026-12-03", referenceToday)).toBe("due_soon");
    expect(classifyDeadlineBucket("2026-12-04", referenceToday)).toBe("due_soon");
    expect(classifyDeadlineBucket("2026-12-10", referenceToday)).toBe("due_soon");
    expect(diffCalendarDays("2026-12-10", referenceToday)).toBe(7);
  });

  it("classifies more than 7 days away as upcoming and yesterday as past", () => {
    expect(classifyDeadlineBucket("2026-12-11", referenceToday)).toBe("upcoming");
    expect(diffCalendarDays("2026-12-11", referenceToday)).toBe(8);
    expect(classifyDeadlineBucket("2026-12-02", referenceToday)).toBe("past");
    expect(diffCalendarDays("2026-12-02", referenceToday)).toBe(-1);
  });

  it("classifies missing or invalid dates as undated", () => {
    expect(classifyDeadlineBucket(null, referenceToday)).toBe("undated");
    expect(classifyDeadlineBucket(undefined, referenceToday)).toBe("undated");
    expect(classifyDeadlineBucket("", referenceToday)).toBe("undated");
    expect(classifyDeadlineBucket("not-a-date", referenceToday)).toBe("undated");
  });

  it("validates leap-year dates and rejects invalid calendar dates", () => {
    expect(isIsoDateOnly("2024-02-29")).toBe(true);
    expect(isIsoDateOnly("2000-02-29")).toBe(true);
    expect(isIsoDateOnly("2026-02-29")).toBe(false);
    expect(isIsoDateOnly("1900-02-29")).toBe(false);
    expect(isIsoDateOnly("2026-04-31")).toBe(false);
    expect(isIsoDateOnly("2026-13-01")).toBe(false);
    expect(isIsoDateOnly("2026-00-10")).toBe(false);
    expect(isIsoDateOnly("2026/12/10")).toBe(false);
    expect(parseNoticeDate("2026-02-29")).toBeNull();
    expect(classifyDeadlineBucket("2026-04-31", referenceToday)).toBe("undated");
  });

  it("preserves date-only values and timestamps without UTC timezone drift", () => {
    expect(parseNoticeDate("2026-12-10")).toEqual({
      raw: "2026-12-10",
      dateOnly: "2026-12-10",
      year: 2026,
      month: 12,
      day: 10,
      precision: "day",
      timezone: null,
    });

    expect(parseNoticeDate("2026-12-10T00:05:00Z")).toEqual({
      raw: "2026-12-10T00:05:00Z",
      dateOnly: "2026-12-10",
      year: 2026,
      month: 12,
      day: 10,
      precision: "datetime",
      timezone: "Z",
    });

    expect(parseNoticeDate("2026-12-10T23:55:00+05:30")).toEqual({
      raw: "2026-12-10T23:55:00+05:30",
      dateOnly: "2026-12-10",
      year: 2026,
      month: 12,
      day: 10,
      precision: "datetime",
      timezone: "+05:30",
    });

    // A midnight UTC timestamp should keep its literal calendar date without shifting backward
    expect(classifyDeadlineBucket("2026-12-10T00:05:00Z", "2026-12-10")).toBe("due_soon");

    // Cross-year calendar math stays exact regardless of local DST/timezone
    expect(classifyDeadlineBucket("2027-01-05", "2026-12-30")).toBe("due_soon");
    expect(classifyDeadlineBucket("2027-01-07", "2026-12-30")).toBe("upcoming");

    // Local calendar formatter uses local year/month/day around early morning
    expect(getLocalTodayIsoDate(new Date(2026, 11, 3, 0, 15, 0))).toBe("2026-12-03");
  });
});
