import { HealthResponseSchema } from "@noticelens/shared";
import type { Request, Response } from "express";
import { getRequestId } from "../middleware/requestId.js";
import type { ApiRuntimeConfig } from "../utils/config.js";
import { sendSuccess } from "../utils/response.js";

/**
 * Returns service health, configured auth/storage modes, and server UTC timestamp.
 */
export function createHealthHandler(config: ApiRuntimeConfig) {
  return (_req: Request, res: Response): void => {
    const requestId = getRequestId(res);
    sendSuccess(
      res,
      200,
      {
        status: "ok",
        authMode: config.authMode,
        storageMode: config.storageMode,
        timestamp: new Date().toISOString(),
      },
      HealthResponseSchema,
      requestId,
    );
  };
}
