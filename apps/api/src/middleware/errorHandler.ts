import type { ApiErrorCode, ApiErrorDetail } from "@noticelens/shared";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { getRequestId } from "./requestId.js";
import { sendError } from "../utils/response.js";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ApiErrorCode;
  public readonly details: ApiErrorDetail[];

  constructor(
    statusCode: number,
    code: ApiErrorCode,
    message: string,
    details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  const requestId = getRequestId(res);
  sendError(
    res,
    404,
    "NOT_FOUND",
    `Route ${req.method} ${req.path} was not found.`,
    requestId,
  );
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  void _next;
  const requestId = getRequestId(res);

  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, requestId, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(
      res,
      500,
      "INTERNAL_ERROR",
      "Server response validation failed.",
      requestId,
    );
    return;
  }

  if (err instanceof SyntaxError && "body" in err) {
    sendError(res, 400, "VALIDATION_ERROR", "Malformed JSON request body.", requestId);
    return;
  }

  console.error(
    JSON.stringify({
      level: "error",
      requestId,
      method: req.method,
      path: req.path,
      errorCode: "INTERNAL_ERROR",
    }),
  );

  sendError(
    res,
    500,
    "INTERNAL_ERROR",
    "An unexpected internal error occurred.",
    requestId,
  );
}
