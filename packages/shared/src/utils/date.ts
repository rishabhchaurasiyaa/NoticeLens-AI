const ISO_DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME_REGEX =
  /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})?$/;
const MS_PER_DAY = 86_400_000;

export type DeadlineBucket = "due_soon" | "upcoming" | "past" | "undated";
export type DatePrecision = "day" | "datetime" | "unknown";

export interface ParsedNoticeDate {
  raw: string;
  dateOnly: string;
  year: number;
  month: number;
  day: number;
  precision: "day" | "datetime";
  timezone: string | null;
}

function splitIsoDateParts(value: string): { year: number; month: number; day: number } | null {
  const match = ISO_DATE_ONLY_REGEX.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const utcCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    utcCheck.getUTCFullYear() !== year ||
    utcCheck.getUTCMonth() !== month - 1 ||
    utcCheck.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Strictly validates `YYYY-MM-DD` calendar dates (including leap years) without calling `new Date("YYYY-MM-DD")`.
 */
export function isIsoDateOnly(value: string): boolean {
  return splitIsoDateParts(value) !== null;
}

/**
 * Parses a notice date (`YYYY-MM-DD` or ISO 8601 datetime) while preserving date precision and timezone ambiguity.
 */
export function parseNoticeDate(value: string | null | undefined): ParsedNoticeDate | null {
  if (typeof value !== "string" || value.length === 0) {
    return null;
  }

  const dateOnlyParts = splitIsoDateParts(value);
  if (dateOnlyParts) {
    return {
      raw: value,
      dateOnly: value,
      year: dateOnlyParts.year,
      month: dateOnlyParts.month,
      day: dateOnlyParts.day,
      precision: "day",
      timezone: null,
    };
  }

  const dtMatch = ISO_DATETIME_REGEX.exec(value);
  if (!dtMatch) {
    return null;
  }

  const datePart = dtMatch[1];
  const hour = Number(dtMatch[2]);
  const minute = Number(dtMatch[3]);
  const second = dtMatch[4] !== undefined ? Number(dtMatch[4]) : 0;
  const timezone = dtMatch[5] ?? null;

  if (
    !datePart ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  if (timezone && timezone !== "Z") {
    const tzSignFree = timezone.slice(1);
    const [tzHourStr, tzMinuteStr] = tzSignFree.split(":");
    const tzHour = Number(tzHourStr);
    const tzMinute = Number(tzMinuteStr);
    if (tzHour < 0 || tzHour > 23 || tzMinute < 0 || tzMinute > 59) {
      return null;
    }
  }

  const parts = splitIsoDateParts(datePart);
  if (!parts) {
    return null;
  }

  return {
    raw: value,
    dateOnly: datePart,
    year: parts.year,
    month: parts.month,
    day: parts.day,
    precision: "datetime",
    timezone,
  };
}

/**
 * Formats the local calendar date as `YYYY-MM-DD` without UTC day drift.
 */
export function getLocalTodayIsoDate(now: Date = new Date()): string {
  const year = String(now.getFullYear()).padStart(4, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Computes `targetDateOnly - referenceDateOnly` in whole calendar days using UTC calendar arithmetic.
 */
export function diffCalendarDays(targetDateOnly: string, referenceDateOnly: string): number {
  const target = splitIsoDateParts(targetDateOnly);
  const reference = splitIsoDateParts(referenceDateOnly);

  if (!target || !reference) {
    throw new RangeError("Both targetDateOnly and referenceDateOnly must be valid YYYY-MM-DD dates");
  }

  const targetUtc = Date.UTC(target.year, target.month - 1, target.day);
  const referenceUtc = Date.UTC(reference.year, reference.month - 1, reference.day);
  return Math.round((targetUtc - referenceUtc) / MS_PER_DAY);
}

/**
 * Classifies a notice deadline into `due_soon` (0..7 days), `upcoming` (>7 days), `past` (<0 days), or `undated`.
 */
export function classifyDeadlineBucket(
  dateInput: string | null | undefined,
  referenceDate?: string,
): DeadlineBucket {
  if (referenceDate !== undefined && !isIsoDateOnly(referenceDate)) {
    throw new RangeError(`Invalid referenceDate "${referenceDate}": expected valid YYYY-MM-DD`);
  }

  const parsed = parseNoticeDate(dateInput);
  if (!parsed) {
    return "undated";
  }

  const today = referenceDate ?? getLocalTodayIsoDate();
  const deltaDays = diffCalendarDays(parsed.dateOnly, today);

  if (deltaDays < 0) {
    return "past";
  }
  if (deltaDays <= 7) {
    return "due_soon";
  }
  return "upcoming";
}
