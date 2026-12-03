import { describe, expect, it } from "vitest";
import { NoticeExtractedPatchSchema, NoticeExtractedSchema } from "./extraction.js";

const validExtractionFixture = {
  title: "Campus Innovation Challenge",
  category: "hackathon",
  organizer: "Student Innovation Cell",
  summary: "A campus-level innovation event.",
  description: null,
  eventStart: null,
  eventEnd: null,
  registrationDeadline: "2026-12-10",
  venue: "University campus",
  mode: "in_person",
  eligibility: ["Current university students"],
  requiredActions: ["Complete the registration form"],
  sourceLinks: ["https://events.example.edu/innovation-challenge"],
  contactDetails: ["innovation@example.edu"],
  uncertainties: ["The notice does not state the event end time."],
  evidenceSnippets: [
    {
      field: "registrationDeadline",
      text: "Register by 10 December 2026",
      page: 1,
    },
  ],
} as const;

describe("NoticeExtractedSchema", () => {
  it("accepts a valid schema-compliant extraction with nullable unknowns and empty arrays", () => {
    const minimalExtraction = {
      ...validExtractionFixture,
      organizer: null,
      registrationDeadline: null,
      venue: null,
      mode: "unknown",
      eligibility: [],
      requiredActions: [],
      sourceLinks: [],
      contactDetails: [],
      uncertainties: ["No registration deadline or organizer was specified in the notice."],
      evidenceSnippets: [],
    };

    expect(NoticeExtractedSchema.parse(validExtractionFixture)).toEqual(validExtractionFixture);
    expect(NoticeExtractedSchema.parse(minimalExtraction)).toEqual(minimalExtraction);
  });

  it("rejects invalid category and mode enum values", () => {
    const badCategory = NoticeExtractedSchema.safeParse({
      ...validExtractionFixture,
      category: "giveaway",
    });
    const badMode = NoticeExtractedSchema.safeParse({
      ...validExtractionFixture,
      mode: "virtual_reality",
    });

    expect(badCategory.success).toBe(false);
    expect(badMode.success).toBe(false);
  });

  it("rejects blank placeholder strings for missing fields instead of null", () => {
    const blankTitle = NoticeExtractedSchema.safeParse({
      ...validExtractionFixture,
      title: "   ",
    });
    const blankOrganizer = NoticeExtractedSchema.safeParse({
      ...validExtractionFixture,
      organizer: "",
    });

    expect(blankTitle.success).toBe(false);
    expect(blankOrganizer.success).toBe(false);
  });

  it("rejects invalid date formats and non-existent calendar dates", () => {
    const proseDate = NoticeExtractedSchema.safeParse({
      ...validExtractionFixture,
      registrationDeadline: "10 December 2026",
    });
    const invalidLeapDate = NoticeExtractedSchema.safeParse({
      ...validExtractionFixture,
      eventStart: "2026-02-29",
    });

    expect(proseDate.success).toBe(false);
    expect(invalidLeapDate.success).toBe(false);
  });

  it("rejects unsafe or malformed sourceLinks", () => {
    const jsLink = NoticeExtractedSchema.safeParse({
      ...validExtractionFixture,
      sourceLinks: ["javascript:alert(1)"],
    });
    const dataLink = NoticeExtractedSchema.safeParse({
      ...validExtractionFixture,
      sourceLinks: ["data:text/html,<h1>Hi</h1>"],
    });
    const malformedLink = NoticeExtractedSchema.safeParse({
      ...validExtractionFixture,
      sourceLinks: ["not a url"],
    });

    expect(jsLink.success).toBe(false);
    expect(dataLink.success).toBe(false);
    expect(malformedLink.success).toBe(false);
  });

  it("validates partial corrections while rejecting empty patch objects", () => {
    expect(
      NoticeExtractedPatchSchema.safeParse({
        registrationDeadline: "2026-12-12",
        venue: "Block 34 Auditorium",
      }).success,
    ).toBe(true);

    expect(NoticeExtractedPatchSchema.safeParse({}).success).toBe(false);
  });
});
