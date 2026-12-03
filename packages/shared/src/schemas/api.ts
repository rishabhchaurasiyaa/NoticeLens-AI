import { z } from "zod";
import { NoticeExtractedSchema } from "./extraction.js";
import {
  AllowedMimeTypeSchema,
  IsoTimestampSchema,
  NoticeStatusSchema,
  SavedActionStatusSchema,
} from "./notice.js";
import { SafeHttpUrlSchema } from "../utils/url.js";

export const API_ERROR_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "PAYLOAD_TOO_LARGE",
  "UNSUPPORTED_MEDIA_TYPE",
  "RATE_LIMITED",
  "AI_SERVICE_ERROR",
  "INTERNAL_ERROR",
] as const;

export const ApiErrorCodeSchema = z.enum(API_ERROR_CODES);

export const ApiErrorDetailSchema = z.object({
  field: z.string().trim().min(1).optional(),
  message: z.string().trim().min(1),
});

export const ApiErrorResponseSchema = z.object({
  error: z.object({
    code: ApiErrorCodeSchema,
    message: z.string().trim().min(1),
    details: z.array(ApiErrorDetailSchema),
  }),
  requestId: z.string().trim().min(1),
});

export const ApiSuccessEnvelopeSchema = z.object({
  data: z.unknown(),
  requestId: z.string().trim().min(1),
});

/**
 * Builds a typed API success response envelope schema `{ data, requestId }`.
 */
export function createApiSuccessSchema<T extends z.ZodType>(dataSchema: T) {
  return z.object({
    data: dataSchema,
    requestId: z.string().trim().min(1),
  });
}

export const AuthModeSchema = z.enum(["demo", "cognito"]);
export const StorageModeSchema = z.enum(["local", "s3"]);

export const ApiConfigSchema = z.object({
  maxUploadBytes: z.number().int().positive(),
  allowedMimeTypes: z.array(AllowedMimeTypeSchema).min(1),
  authMode: AuthModeSchema,
  storageMode: StorageModeSchema,
  demoAvailable: z.boolean(),
});

export const HealthResponseSchema = z.object({
  status: z.literal("ok"),
  authMode: AuthModeSchema,
  storageMode: StorageModeSchema,
  timestamp: IsoTimestampSchema,
});

export const DemoSessionResponseSchema = z.object({
  sessionToken: z.string().trim().min(1),
  userId: z.string().trim().min(1),
  mode: z.literal("demo"),
  expiresAt: IsoTimestampSchema,
});

const LocalApiPathSchema = z.string().regex(/^\/api\/v1\/[^\s]+$/);

export const PresignUploadRequestSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  mimeType: AllowedMimeTypeSchema,
  sizeBytes: z.number().int().positive(),
});

export const PresignUploadResponseSchema = z.object({
  uploadUrl: z.union([SafeHttpUrlSchema, LocalApiPathSchema]),
  objectKey: z.string().trim().min(1),
  noticeId: z.string().trim().min(1),
  expiresInSeconds: z.number().int().positive(),
});

export const AnalyzeNoticeRequestSchema = z.object({
  noticeId: z.string().trim().min(1),
  objectKey: z.string().trim().min(1),
});

export const AnalyzeNoticeResponseSchema = z.object({
  noticeId: z.string().trim().min(1),
  status: NoticeStatusSchema,
  extracted: NoticeExtractedSchema,
});

export const NoticeSourcePreviewResponseSchema = z.object({
  previewUrl: z.union([SafeHttpUrlSchema, LocalApiPathSchema]),
  mimeType: AllowedMimeTypeSchema,
  fileName: z.string().trim().min(1),
  expiresInSeconds: z.number().int().positive(),
});

export const SaveNoticeRequestSchema = z.object({
  actionStatus: SavedActionStatusSchema.optional(),
});

export const UpdateSavedActionSchema = z.object({
  actionStatus: SavedActionStatusSchema,
});

export const UpdateDeadlineRequestSchema = z.object({
  completed: z.boolean(),
});

export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;
export type ApiErrorDetail = z.infer<typeof ApiErrorDetailSchema>;
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
export interface ApiSuccessResponse<T> {
  data: T;
  requestId: string;
}
export type ApiConfig = z.infer<typeof ApiConfigSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
export type DemoSessionResponse = z.infer<typeof DemoSessionResponseSchema>;
export type PresignUploadRequest = z.infer<typeof PresignUploadRequestSchema>;
export type PresignUploadResponse = z.infer<typeof PresignUploadResponseSchema>;
export type AnalyzeNoticeRequest = z.infer<typeof AnalyzeNoticeRequestSchema>;
export type AnalyzeNoticeResponse = z.infer<typeof AnalyzeNoticeResponseSchema>;
export type NoticeSourcePreviewResponse = z.infer<typeof NoticeSourcePreviewResponseSchema>;
export type SaveNoticeRequest = z.infer<typeof SaveNoticeRequestSchema>;
export type UpdateSavedAction = z.infer<typeof UpdateSavedActionSchema>;
export type UpdateDeadlineRequest = z.infer<typeof UpdateDeadlineRequestSchema>;
