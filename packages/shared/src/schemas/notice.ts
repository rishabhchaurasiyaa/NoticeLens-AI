import { z } from "zod";
import { classifyDeadlineBucket, type DeadlineBucket } from "../utils/date.js";
import { NoticeDateStringSchema, NoticeExtractedSchema } from "./extraction.js";

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
] as const;

export const DEFAULT_MAX_UPLOAD_BYTES = 10_485_760 as const;

export const NOTICE_VISIBILITIES = ["private", "public_demo"] as const;
export const NOTICE_STATUSES = ["uploaded", "processing", "ready", "failed"] as const;
export const SAVED_ACTION_STATUSES = ["not_started", "in_progress", "completed"] as const;
export const DATE_PRECISIONS = ["day", "datetime", "unknown"] as const;
export const DEADLINE_BUCKETS = ["due_soon", "upcoming", "past", "undated"] as const;
export const DEADLINE_STATUSES = ["active", "completed"] as const;
export const DEADLINE_DISPLAY_STATES = [...DEADLINE_BUCKETS, "completed"] as const;

export const IsoTimestampSchema = z.iso.datetime({ offset: true });
export const AllowedMimeTypeSchema = z.enum(ALLOWED_MIME_TYPES);
export const NoticeVisibilitySchema = z.enum(NOTICE_VISIBILITIES);
export const NoticeStatusSchema = z.enum(NOTICE_STATUSES);
export const SavedActionStatusSchema = z.enum(SAVED_ACTION_STATUSES);
export const DatePrecisionSchema = z.enum(DATE_PRECISIONS);
export const DeadlineBucketSchema = z.enum(DEADLINE_BUCKETS);
export const DeadlineStatusSchema = z.enum(DEADLINE_STATUSES);
export const DeadlineDisplayStateSchema = z.enum(DEADLINE_DISPLAY_STATES);

export const NoticeSourceSchema = z.object({
  fileName: z.string().trim().min(1),
  mimeType: AllowedMimeTypeSchema,
  sizeBytes: z.number().int().positive(),
  s3ObjectKey: z.string().trim().min(1),
  uploadedAt: IsoTimestampSchema,
});

export const NoticeAiMetadataSchema = z.object({
  provider: z.literal("google"),
  model: z.string().trim().min(1),
  schemaVersion: z.string().trim().min(1),
  processedAt: IsoTimestampSchema,
});

export const NoticeRecordSchema = z
  .object({
    noticeId: z.string().trim().min(1),
    ownerId: z.string().trim().min(1),
    visibility: NoticeVisibilitySchema,
    status: NoticeStatusSchema,
    source: NoticeSourceSchema,
    extracted: NoticeExtractedSchema.nullable(),
    ai: NoticeAiMetadataSchema.nullable(),
    createdAt: IsoTimestampSchema,
    updatedAt: IsoTimestampSchema,
  })
  .superRefine((record, ctx) => {
    if (record.status === "ready") {
      if (record.extracted === null) {
        ctx.addIssue({
          code: "custom",
          path: ["extracted"],
          message: "extracted must be populated when notice status is ready",
        });
      }
      if (record.ai === null) {
        ctx.addIssue({
          code: "custom",
          path: ["ai"],
          message: "ai metadata must be populated when notice status is ready",
        });
      }
    }
  });

export const SavedNoticeSchema = z.object({
  userId: z.string().trim().min(1),
  noticeId: z.string().trim().min(1),
  savedAt: IsoTimestampSchema,
  actionStatus: SavedActionStatusSchema,
});

export const DeadlineRecordSchema = z
  .object({
    deadlineId: z.string().trim().min(1),
    userId: z.string().trim().min(1),
    noticeId: z.string().trim().min(1),
    label: z.string().trim().min(1),
    date: NoticeDateStringSchema.nullable(),
    datePrecision: DatePrecisionSchema,
    timezone: z.string().trim().min(1).nullable(),
    status: DeadlineStatusSchema,
    createdAt: IsoTimestampSchema,
  })
  .superRefine((deadline, ctx) => {
    if (deadline.date === null && deadline.datePrecision !== "unknown") {
      ctx.addIssue({
        code: "custom",
        path: ["datePrecision"],
        message: "datePrecision must be unknown when date is null",
      });
    }
  });

export type AllowedMimeType = z.infer<typeof AllowedMimeTypeSchema>;
export type NoticeVisibility = z.infer<typeof NoticeVisibilitySchema>;
export type NoticeStatus = z.infer<typeof NoticeStatusSchema>;
export type SavedActionStatus = z.infer<typeof SavedActionStatusSchema>;
export type DatePrecisionType = z.infer<typeof DatePrecisionSchema>;
export type DeadlineStatus = z.infer<typeof DeadlineStatusSchema>;
export type DeadlineDisplayState = DeadlineBucket | "completed";
export type NoticeSource = z.infer<typeof NoticeSourceSchema>;
export type NoticeAiMetadata = z.infer<typeof NoticeAiMetadataSchema>;
export type NoticeRecord = z.infer<typeof NoticeRecordSchema>;
export type SavedNotice = z.infer<typeof SavedNoticeSchema>;
export type DeadlineRecord = z.infer<typeof DeadlineRecordSchema>;

export const NOTICE_STATUS_TRANSITIONS: Record<NoticeStatus, readonly NoticeStatus[]> = {
  uploaded: ["processing", "ready", "failed"],
  processing: ["ready", "failed"],
  ready: ["ready"],
  failed: ["processing"],
};

/**
 * Checks whether a notice lifecycle status transition is permitted.
 */
export function canTransitionNoticeStatus(from: NoticeStatus, to: NoticeStatus): boolean {
  return NOTICE_STATUS_TRANSITIONS[from].includes(to);
}

/**
 * Computes the UI display state for a deadline dynamically from its persisted lifecycle status and date.
 */
export function resolveDeadlineDisplayState(
  deadline: Pick<DeadlineRecord, "date" | "status">,
  referenceDate?: string,
): DeadlineDisplayState {
  if (deadline.status === "completed") {
    return "completed";
  }
  return classifyDeadlineBucket(deadline.date, referenceDate);
}
