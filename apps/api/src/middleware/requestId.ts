import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const SAFE_REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{4,64}$/;

/**
 * Resolves the correlation ID from `res.locals` or generates a fallback ID.
 */
export function getRequestId(res: Response): string {
  const existing = res.locals.requestId;
  return typeof existing === "string" && existing.length > 0
    ? existing
    : `req_${randomUUID()}`;
}

/**
 * Attaches a sanitized `requestId` to `res.locals` and echoes it in `X-Request-Id`.
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const headerValue = req.header("x-request-id")?.trim();
  const requestId =
    headerValue && SAFE_REQUEST_ID_PATTERN.test(headerValue)
      ? headerValue
      : `req_${randomUUID()}`;

  res.locals.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}
