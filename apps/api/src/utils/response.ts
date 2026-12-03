import {
  ApiErrorResponseSchema,
  createApiSuccessSchema,
  type ApiErrorCode,
  type ApiErrorDetail,
} from "@noticelens/shared";
import type { Response } from "express";
import type { z } from "zod";

/**
 * Validates `data` against `dataSchema` and emits `{ data, requestId }`.
 */
export function sendSuccess<T extends z.ZodType>(
  res: Response,
  statusCode: number,
  data: z.infer<T>,
  dataSchema: T,
  requestId: string,
): void {
  const envelopeSchema = createApiSuccessSchema(dataSchema);
  const payload = envelopeSchema.parse({ data, requestId });
  res.status(statusCode).json(payload);
}

/**
 * Emits a standardized `{ error, requestId }` JSON payload validated against `ApiErrorResponseSchema`.
 */
export function sendError(
  res: Response,
  statusCode: number,
  code: ApiErrorCode,
  message: string,
  requestId: string,
  details: ApiErrorDetail[] = [],
): void {
  const payload = ApiErrorResponseSchema.parse({
    error: { code, message, details },
    requestId,
  });
  res.status(statusCode).json(payload);
}
