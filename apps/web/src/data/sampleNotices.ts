import { z } from "zod";
import {
  IsoTimestampSchema,
  NoticeExtractedSchema,
  NoticeSourceSchema,
  NoticeStatusSchema,
  NoticeVisibilitySchema,
  SavedNoticeSchema,
  getLocalTodayIsoDate,
  isIsoDateOnly,
  type NoticeExtracted,
  type NoticeSource,
  type SavedNotice,
} from "@noticelens/shared";

export const SAMPLE_OWNER_ID = "usr_demo_curated" as const;
export const SAMPLE_DEMO_USER_ID = "usr_demo_sample" as const;

export const SampleNoticeSchema = z.object({
  noticeId: z.string().trim().min(1),
  ownerId: z.string().trim().min(1),
  visibility: z.literal(NoticeVisibilitySchema.enum.public_demo),
  status: z.literal(NoticeStatusSchema.enum.ready),
  source: NoticeSourceSchema,
  extracted: NoticeExtractedSchema,
  ai: z.null(),
  createdAt: IsoTimestampSchema,
  updatedAt: IsoTimestampSchema,
  isSample: z.literal(true),
  originLabel: z.literal("Sample Demo"),
  isNew: z.boolean(),
  defaultSaved: z.boolean(),
});

export interface SampleNoticeItem {
  readonly noticeId: string;
  readonly ownerId: string;
  readonly visibility: "public_demo";
  readonly status: "ready";
  readonly source: NoticeSource;
  readonly extracted: NoticeExtracted;
  readonly ai: null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly isSample: true;
  readonly originLabel: "Sample Demo";
  readonly isNew: boolean;
  readonly defaultSaved: boolean;
}

export interface SampleStudentProfile {
  readonly displayName: string;
  readonly major: string;
  readonly studyYear: number;
  readonly interests: readonly string[];
}

export const SAMPLE_STUDENT_PROFILE: SampleStudentProfile = Object.freeze({
  displayName: "Demo Student",
  major: "Computer Science and Engineering",
  studyYear: 2,
  interests: Object.freeze(["hackathons", "internships", "workshops"]),
});

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    if (Array.isArray(value)) {
      for (const item of value) {
        deepFreeze(item);
      }
    } else {
      for (const propValue of Object.values(value as Record<string, unknown>)) {
        deepFreeze(propValue);
      }
    }
    Object.freeze(value);
  }
  return value;
}

/**
 * Resolves a validated YYYY-MM-DD reference date, defaulting to local calendar today.
 */
export function resolveReferenceIsoDate(referenceDate?: string): string {
  if (referenceDate === undefined) {
    return getLocalTodayIsoDate();
  }
  if (!isIsoDateOnly(referenceDate)) {
    throw new RangeError(`Invalid referenceDate "${referenceDate}": expected valid YYYY-MM-DD`);
  }
  return referenceDate;
}

function addDaysToIsoDate(baseIsoDate: string, deltaDays: number): string {
  const validBase = resolveReferenceIsoDate(baseIsoDate);
  const [yearStr, monthStr, dayStr] = validBase.split("-");
  const utc = new Date(
    Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr) + deltaDays),
  );
  const year = String(utc.getUTCFullYear()).padStart(4, "0");
  const month = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const day = String(utc.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildIsoTimestamp(isoDate: string, timeSuffix = "08:00:00Z"): string {
  const validDate = resolveReferenceIsoDate(isoDate);
  return `${validDate}T${timeSuffix}`;
}

/**
 * Returns a read-only, schema-validated set of curated sample campus notices (never Gemini-extracted).
 */
export function getSampleNotices(referenceDate?: string): readonly SampleNoticeItem[] {
  const baseDate = resolveReferenceIsoDate(referenceDate);

  const rawNotices: SampleNoticeItem[] = [
    {
      noticeId: "sample_ntc_01",
      ownerId: SAMPLE_OWNER_ID,
      visibility: "public_demo",
      status: "ready",
      source: {
        fileName: "campus-innovation-challenge-2026.pdf",
        mimeType: "application/pdf",
        sizeBytes: 248_320,
        s3ObjectKey: "demo/samples/sample_ntc_01/source.pdf",
        uploadedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -2), "09:15:00Z"),
      },
      extracted: {
        title: "Campus Innovation Challenge 2026",
        category: "hackathon",
        organizer: "Student Innovation Cell",
        summary:
          "36-hour inter-university student hackathon and product buildathon focused on campus sustainability, ed-tech, and developer tools.",
        description:
          "Student teams collaborate over a weekend sprint to build and demonstrate working software or hardware prototypes on campus.",
        eventStart: addDaysToIsoDate(baseDate, 11),
        eventEnd: addDaysToIsoDate(baseDate, 12),
        registrationDeadline: addDaysToIsoDate(baseDate, 4),
        venue: "Block 34 Auditorium, Main Campus",
        mode: "in_person",
        eligibility: [
          "Full-time undergraduate and postgraduate students",
          "Teams of 2 to 4 members",
        ],
        requiredActions: ["Submit team abstract and member list through the event registration form"],
        sourceLinks: [],
        contactDetails: [],
        uncertainties: [],
        evidenceSnippets: [
          {
            field: "registrationDeadline",
            text: "Sample registration deadline is set 4 days ahead for evaluation.",
            page: 1,
          },
          {
            field: "eligibility",
            text: "Open to full-time undergraduate and postgraduate students in teams of 2 to 4.",
            page: 1,
          },
        ],
      },
      ai: null,
      createdAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -2), "09:15:00Z"),
      updatedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -2), "09:15:00Z"),
      isSample: true,
      originLabel: "Sample Demo",
      isNew: true,
      defaultSaved: true,
    },
    {
      noticeId: "sample_ntc_02",
      ownerId: SAMPLE_OWNER_ID,
      visibility: "public_demo",
      status: "ready",
      source: {
        fileName: "summer-swe-internship-drive.pdf",
        mimeType: "application/pdf",
        sizeBytes: 312_480,
        s3ObjectKey: "demo/samples/sample_ntc_02/source.pdf",
        uploadedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -1), "10:30:00Z"),
      },
      extracted: {
        title: "Summer Software Engineering Internship Drive",
        category: "internship",
        organizer: "Career Services & Placement Cell",
        summary:
          "On-campus and hybrid summer internship selection process for product engineering and cloud infrastructure roles.",
        description:
          "Includes pre-placement orientation, an online coding evaluation, and technical interview rounds.",
        eventStart: addDaysToIsoDate(baseDate, 9),
        eventEnd: null,
        registrationDeadline: addDaysToIsoDate(baseDate, 2),
        venue: "Placement Seminar Hall & Assessment Portal",
        mode: "hybrid",
        eligibility: [
          "B.Tech / M.Tech CSE, IT, and ECE students",
          "Minimum 7.0 CGPA with no active backlogs",
        ],
        requiredActions: ["Upload updated single-page resume and complete profile verification"],
        sourceLinks: [],
        contactDetails: [],
        uncertainties: ["Interview slot schedule is not specified in this sample notice."],
        evidenceSnippets: [
          {
            field: "eligibility",
            text: "Eligible branches: B.Tech / M.Tech CSE, IT, and ECE with >= 7.0 CGPA and no active backlogs.",
            page: 1,
          },
          {
            field: "uncertainties",
            text: "Interview slot schedule will be announced after shortlisting.",
            page: 1,
          },
        ],
      },
      ai: null,
      createdAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -1), "10:30:00Z"),
      updatedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -1), "10:30:00Z"),
      isSample: true,
      originLabel: "Sample Demo",
      isNew: true,
      defaultSaved: true,
    },
    {
      noticeId: "sample_ntc_03",
      ownerId: SAMPLE_OWNER_ID,
      visibility: "public_demo",
      status: "ready",
      source: {
        fileName: "cloud-distributed-systems-poster.png",
        mimeType: "image/png",
        sizeBytes: 418_900,
        s3ObjectKey: "demo/samples/sample_ntc_03/source.png",
        uploadedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -1), "14:00:00Z"),
      },
      extracted: {
        title: "Applied Cloud & Distributed Systems Workshop",
        category: "workshop",
        organizer: "ACM Student Chapter",
        summary:
          "Hands-on technical workshop covering serverless APIs, observability, and resilient queue patterns.",
        description:
          "Guided lab session walking through API structure, structured logging, and queue retry strategies.",
        eventStart: addDaysToIsoDate(baseDate, 14),
        eventEnd: addDaysToIsoDate(baseDate, 14),
        registrationDeadline: addDaysToIsoDate(baseDate, 10),
        venue: "Engineering Lab 204",
        mode: "in_person",
        eligibility: ["Open to all engineering years; bring a laptop with Node.js installed"],
        requiredActions: ["Reserve a lab seat before capacity fills"],
        sourceLinks: [],
        contactDetails: [],
        uncertainties: [],
        evidenceSnippets: [
          {
            field: "venue",
            text: "Hosted in Engineering Lab 204.",
            page: 1,
          },
          {
            field: "requiredActions",
            text: "Advance seat reservation is required due to lab capacity.",
            page: 1,
          },
        ],
      },
      ai: null,
      createdAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -1), "14:00:00Z"),
      updatedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -1), "14:00:00Z"),
      isSample: true,
      originLabel: "Sample Demo",
      isNew: true,
      defaultSaved: false,
    },
    {
      noticeId: "sample_ntc_04",
      ownerId: SAMPLE_OWNER_ID,
      visibility: "public_demo",
      status: "ready",
      source: {
        fileName: "stem-scholarship-renewal-circular.pdf",
        mimeType: "application/pdf",
        sizeBytes: 184_600,
        s3ObjectKey: "demo/samples/sample_ntc_04/source.pdf",
        uploadedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -5), "11:00:00Z"),
      },
      extracted: {
        title: "Merit-Cum-Means STEM Scholarship Renewal",
        category: "scholarship",
        organizer: "Office of Student Welfare",
        summary:
          "Annual tuition assistance renewal window for continuing undergraduate science and engineering scholars.",
        description: null,
        eventStart: null,
        eventEnd: null,
        registrationDeadline: addDaysToIsoDate(baseDate, 18),
        venue: "University Scholarship Portal",
        mode: "online",
        eligibility: [
          "Continuing full-time undergraduate students with CGPA >= 8.0",
          "Supporting income verification documents required",
        ],
        requiredActions: ["Submit income certificate and previous semester grade sheet"],
        sourceLinks: [],
        contactDetails: [],
        uncertainties: [
          "Disbursement date is subject to committee review and is not specified in this notice.",
        ],
        evidenceSnippets: [
          {
            field: "eligibility",
            text: "Applicants must be continuing undergraduate scholars holding CGPA >= 8.0.",
            page: 1,
          },
          {
            field: "uncertainties",
            text: "Committee disbursement schedule will follow verification review.",
            page: 1,
          },
        ],
      },
      ai: null,
      createdAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -5), "11:00:00Z"),
      updatedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -5), "11:00:00Z"),
      isSample: true,
      originLabel: "Sample Demo",
      isNew: false,
      defaultSaved: false,
    },
    {
      noticeId: "sample_ntc_05",
      ownerId: SAMPLE_OWNER_ID,
      visibility: "public_demo",
      status: "ready",
      source: {
        fileName: "robotics-design-showcase-flyer.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 356_200,
        s3ObjectKey: "demo/samples/sample_ntc_05/source.jpg",
        uploadedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -6), "16:20:00Z"),
      },
      extracted: {
        title: "Autonomous Robotics Design Showcase",
        category: "competition",
        organizer: "Robotics & Mechatronics Society",
        summary:
          "Inter-departmental rover navigation and sensor-fusion competition open to cross-disciplinary student teams.",
        description:
          "Student hardware teams build, calibrate, and test autonomous rovers across an indoor arena course.",
        eventStart: addDaysToIsoDate(baseDate, 32),
        eventEnd: addDaysToIsoDate(baseDate, 33),
        registrationDeadline: addDaysToIsoDate(baseDate, 24),
        venue: "Central Innovation Arena",
        mode: "in_person",
        eligibility: ["Registered campus teams of 3 to 5 students"],
        requiredActions: ["Submit bill of materials and safety checklist"],
        sourceLinks: [],
        contactDetails: [],
        uncertainties: [],
        evidenceSnippets: [
          {
            field: "eligibility",
            text: "Open to registered campus teams consisting of 3 to 5 students.",
            page: 1,
          },
        ],
      },
      ai: null,
      createdAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -6), "16:20:00Z"),
      updatedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -6), "16:20:00Z"),
      isSample: true,
      originLabel: "Sample Demo",
      isNew: false,
      defaultSaved: false,
    },
    {
      noticeId: "sample_ntc_06",
      ownerId: SAMPLE_OWNER_ID,
      visibility: "public_demo",
      status: "ready",
      source: {
        fileName: "capstone-review-guidelines-circular.pdf",
        mimeType: "application/pdf",
        sizeBytes: 162_400,
        s3ObjectKey: "demo/samples/sample_ntc_06/source.pdf",
        uploadedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -7), "08:45:00Z"),
      },
      extracted: {
        title: "End-Semester Capstone Review Guidelines Circular",
        category: "academic",
        organizer: "Office of the Dean — Academics",
        summary:
          "Academic circular detailing formatting standards, panel evaluation rubric, and attendance instructions for semester capstone evaluations.",
        description: null,
        eventStart: addDaysToIsoDate(baseDate, 16),
        eventEnd: null,
        registrationDeadline: null,
        venue: "Department Seminar Rooms",
        mode: "in_person",
        eligibility: ["Final-year capstone project teams"],
        requiredActions: ["Confirm panel slot with department project coordinator"],
        sourceLinks: [],
        contactDetails: [],
        uncertainties: [
          "Report submission date varies by department and is not specified in this circular.",
        ],
        evidenceSnippets: [
          {
            field: "eligibility",
            text: "Applies to final-year capstone project teams across engineering departments.",
            page: 1,
          },
          {
            field: "uncertainties",
            text: "No universal registration deadline is stated; report dates are set per department.",
            page: 1,
          },
        ],
      },
      ai: null,
      createdAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -7), "08:45:00Z"),
      updatedAt: buildIsoTimestamp(addDaysToIsoDate(baseDate, -7), "08:45:00Z"),
      isSample: true,
      originLabel: "Sample Demo",
      isNew: false,
      defaultSaved: false,
    },
  ];

  const validated = rawNotices.map((item) => SampleNoticeSchema.parse(item));
  return deepFreeze(validated);
}

/**
 * Returns default bookmarked sample notice IDs as a mutable Set for local session state initialization.
 */
export function getDefaultSavedNoticeIds(
  notices: readonly SampleNoticeItem[] = getSampleNotices(),
): Set<string> {
  return new Set(notices.filter((notice) => notice.defaultSaved).map((notice) => notice.noticeId));
}

/**
 * Converts active saved notice IDs into schema-validated SavedNotice records for demo inspection.
 */
export function getSampleSavedRecords(
  notices: readonly SampleNoticeItem[],
  savedIds: ReadonlySet<string>,
  referenceDate?: string,
): readonly SavedNotice[] {
  const baseDate = resolveReferenceIsoDate(referenceDate);
  const savedAt = buildIsoTimestamp(baseDate, "09:00:00Z");

  return deepFreeze(
    notices
      .filter((notice) => savedIds.has(notice.noticeId))
      .map((notice) =>
        SavedNoticeSchema.parse({
          userId: SAMPLE_DEMO_USER_ID,
          noticeId: notice.noticeId,
          savedAt,
          actionStatus: "not_started",
        }),
      ),
  );
}
