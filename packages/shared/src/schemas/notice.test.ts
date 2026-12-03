import { describe, expect, it } from "vitest";
import {
  ApiConfigSchema,
  ApiErrorResponseSchema,
  AnalyzeNoticeResponseSchema,
  PresignUploadRequestSchema,
  createApiSuccessSchema,
} from "./api.js";
import {
  DeadlineBucketSchema,
  DeadlineRecordSchema,
  DeadlineStatusSchema,
  NoticeRecordSchema,
  SavedNoticeSchema,
  canTransitionNoticeStatus,
  resolveDeadlineDisplayState,
} from "./notice.js";
import { QuestionRequestSchema, QuestionResponseSchema } from "./qa.js";

const validNoticeFixture = {
  noticeId: "ntc_01J...",
  ownerId: "usr_01J...",
  visibility: "private",
  status: "ready",
  source: {
    fileName: "hackathon-notice.pdf",
    mimeType: "application/pdf",
    sizeBytes: 245120,
    s3ObjectKey: "uploads/usr_01J.../ntc_01J.../source.pdf",
    uploadedAt: "2026-12-03T08:10:00Z",
  },
  extracted: {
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
    sourceLinks: [],
    contactDetails: [],
    uncertainties: ["The notice does not state the event end time."],
    evidenceSnippets: [
      {
        field: "registrationDeadline",
        text: "Register by 10 December 2026",
        page: 1,
      },
    ],
  },
  ai: {
    provider: "google",
    model: "gemini-3.8-flash",
    schemaVersion: "1.0",
    processedAt: "2026-12-03T08:10:14Z",
  },
  createdAt: "2026-12-03T08:10:00Z",
  updatedAt: "2026-12-03T08:10:14Z",
} as const;

describe("Notice, SavedNotice, and Deadline schemas", () => {
  it("validates documented NoticeRecord, SavedNotice, and DeadlineRecord shapes", () => {
    expect(NoticeRecordSchema.parse(validNoticeFixture)).toEqual(validNoticeFixture);

    const saved = {
      userId: "usr_01J...",
      noticeId: "ntc_01J...",
      savedAt: "2026-12-03T08:20:00Z",
      actionStatus: "not_started",
    };
    expect(SavedNoticeSchema.parse(saved)).toEqual(saved);

    const datedDeadline = {
      deadlineId: "ddl_01J...",
      userId: "usr_01J...",
      noticeId: "ntc_01J...",
      label: "Registration deadline",
      date: "2026-12-10",
      datePrecision: "day",
      timezone: null,
      status: "active",
      createdAt: "2026-12-03T08:10:14Z",
    };
    expect(DeadlineRecordSchema.parse(datedDeadline)).toEqual(datedDeadline);

    const undatedDeadline = {
      ...datedDeadline,
      date: null,
      datePrecision: "unknown",
      status: "active",
    };
    expect(DeadlineRecordSchema.parse(undatedDeadline)).toEqual(undatedDeadline);
  });

  it("separates persisted deadline lifecycle status from dynamic display bucket", () => {
    expect(DeadlineStatusSchema.options).toEqual(["active", "completed"]);
    expect(DeadlineBucketSchema.options).toEqual(["due_soon", "upcoming", "past", "undated"]);

    // Never allow storing time-sensitive buckets as persisted lifecycle status
    for (const bucketStatus of ["due_soon", "upcoming", "past", "undated"]) {
      expect(
        DeadlineRecordSchema.safeParse({
          deadlineId: "ddl_01J...",
          userId: "usr_01J...",
          noticeId: "ntc_01J...",
          label: "Registration deadline",
          date: "2026-12-10",
          datePrecision: "day",
          timezone: null,
          status: bucketStatus,
          createdAt: "2026-12-03T08:10:14Z",
        }).success,
      ).toBe(false);
    }

    const activeNullDate = DeadlineRecordSchema.parse({
      deadlineId: "ddl_undated",
      userId: "usr_01J...",
      noticeId: "ntc_01J...",
      label: "Application deadline",
      date: null,
      datePrecision: "unknown",
      timezone: null,
      status: "active",
      createdAt: "2026-12-03T08:10:14Z",
    });
    expect(resolveDeadlineDisplayState(activeNullDate, "2026-12-03")).toBe("undated");

    const activeTomorrow = DeadlineRecordSchema.parse({
      ...activeNullDate,
      deadlineId: "ddl_tomorrow",
      date: "2026-12-04",
      datePrecision: "day",
    });
    expect(resolveDeadlineDisplayState(activeTomorrow, "2026-12-03")).toBe("due_soon");

    const activeUpcoming = DeadlineRecordSchema.parse({
      ...activeNullDate,
      deadlineId: "ddl_upcoming",
      date: "2026-12-15",
      datePrecision: "day",
    });
    expect(resolveDeadlineDisplayState(activeUpcoming, "2026-12-03")).toBe("upcoming");

    const activePast = DeadlineRecordSchema.parse({
      ...activeNullDate,
      deadlineId: "ddl_past",
      date: "2026-12-01",
      datePrecision: "day",
    });
    expect(resolveDeadlineDisplayState(activePast, "2026-12-03")).toBe("past");

    // Completed always displays completed regardless of past, due_soon, upcoming, or null date
    for (const dateCase of [
      { date: null, datePrecision: "unknown" as const },
      { date: "2026-12-01", datePrecision: "day" as const },
      { date: "2026-12-04", datePrecision: "day" as const },
      { date: "2026-12-15", datePrecision: "day" as const },
    ]) {
      const completedRecord = DeadlineRecordSchema.parse({
        ...activeNullDate,
        deadlineId: "ddl_done",
        date: dateCase.date,
        datePrecision: dateCase.datePrecision,
        status: "completed",
      });
      expect(resolveDeadlineDisplayState(completedRecord, "2026-12-03")).toBe("completed");
    }

    // Changing referenceDate recalculates display bucket without changing persisted status
    expect(resolveDeadlineDisplayState(activeUpcoming, "2026-12-03")).toBe("upcoming");
    expect(resolveDeadlineDisplayState(activeUpcoming, "2026-12-10")).toBe("due_soon");
    expect(resolveDeadlineDisplayState(activeUpcoming, "2026-12-16")).toBe("past");
    expect(activeUpcoming.status).toBe("active");
  });

  it("rejects invalid required fields and inconsistent ready/undated states", () => {
    expect(
      NoticeRecordSchema.safeParse({
        ...validNoticeFixture,
        status: "ready",
        extracted: null,
      }).success,
    ).toBe(false);

    expect(
      NoticeRecordSchema.safeParse({
        ...validNoticeFixture,
        source: {
          ...validNoticeFixture.source,
          mimeType: "application/zip",
        },
      }).success,
    ).toBe(false);

    expect(
      DeadlineRecordSchema.safeParse({
        deadlineId: "ddl_01J...",
        userId: "usr_01J...",
        noticeId: "ntc_01J...",
        label: "Registration deadline",
        date: null,
        datePrecision: "day",
        timezone: null,
        status: "active",
        createdAt: "2026-12-03T08:10:14Z",
      }).success,
    ).toBe(false);
  });

  it("enforces documented notice lifecycle status transitions", () => {
    expect(canTransitionNoticeStatus("uploaded", "processing")).toBe(true);
    expect(canTransitionNoticeStatus("processing", "ready")).toBe(true);
    expect(canTransitionNoticeStatus("processing", "failed")).toBe(true);
    expect(canTransitionNoticeStatus("failed", "processing")).toBe(true);
    expect(canTransitionNoticeStatus("ready", "ready")).toBe(true);

    expect(canTransitionNoticeStatus("ready", "uploaded")).toBe(false);
    expect(canTransitionNoticeStatus("ready", "failed")).toBe(false);
    expect(canTransitionNoticeStatus("failed", "ready")).toBe(false);
  });
});

describe("Question and Answer contracts", () => {
  it("validates grounded question requests and both answerable and unsupported responses", () => {
    expect(
      QuestionRequestSchema.parse({ question: "What is the registration deadline?" }),
    ).toEqual({ question: "What is the registration deadline?" });

    expect(QuestionRequestSchema.safeParse({ question: "   " }).success).toBe(false);

    const answerable = {
      answerable: true,
      answer: "The registration deadline is 10 December 2026.",
      evidence: [
        {
          field: "registrationDeadline",
          text: "Register by 10 December 2026",
          page: 1,
        },
      ],
    };
    expect(QuestionResponseSchema.parse(answerable)).toEqual(answerable);

    const unsupported = {
      answerable: false,
      answer: "The notice does not specify the event end time.",
      evidence: [],
    };
    expect(QuestionResponseSchema.parse(unsupported)).toEqual(unsupported);
  });

  it("rejects malformed evidence snippets inside Q&A responses", () => {
    const invalidPage = QuestionResponseSchema.safeParse({
      answerable: true,
      answer: "The registration deadline is 10 December 2026.",
      evidence: [
        {
          field: "registrationDeadline",
          text: "Register by 10 December 2026",
          page: 0,
        },
      ],
    });

    expect(invalidPage.success).toBe(false);
  });
});

describe("API config and envelope contracts", () => {
  it("validates documented config, presign, analyze envelope, and error payloads", () => {
    expect(
      ApiConfigSchema.parse({
        maxUploadBytes: 10_485_760,
        allowedMimeTypes: ["application/pdf", "image/png", "image/jpeg"],
        authMode: "demo",
        storageMode: "local",
        demoAvailable: true,
      }).maxUploadBytes,
    ).toBe(10_485_760);

    expect(
      PresignUploadRequestSchema.parse({
        fileName: "notice.pdf",
        mimeType: "application/pdf",
        sizeBytes: 245120,
      }).mimeType,
    ).toBe("application/pdf");

    const analyzeEnvelopeSchema = createApiSuccessSchema(AnalyzeNoticeResponseSchema);
    expect(
      analyzeEnvelopeSchema.safeParse({
        data: {
          noticeId: "ntc_01J...",
          status: "ready",
          extracted: validNoticeFixture.extracted,
        },
        requestId: "req_123",
      }).success,
    ).toBe(true);

    expect(
      ApiErrorResponseSchema.parse({
        error: {
          code: "VALIDATION_ERROR",
          message: "The uploaded file type is not supported.",
          details: [],
        },
        requestId: "req_123",
      }).error.code,
    ).toBe("VALIDATION_ERROR");
  });
});
