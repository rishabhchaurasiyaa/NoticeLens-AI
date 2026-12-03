import { ApiConfigSchema } from "@noticelens/shared";
import type { Request, Response } from "express";
import { getRequestId } from "../middleware/requestId.js";
import { toPublicApiConfig, type ApiRuntimeConfig } from "../utils/config.js";
import { sendSuccess } from "../utils/response.js";

/**
 * Returns non-secret client configuration (upload limits, allowed MIME types, runtime modes).
 */
export function createConfigHandler(config: ApiRuntimeConfig) {
  return (_req: Request, res: Response): void => {
    const requestId = getRequestId(res);
    sendSuccess(res, 200, toPublicApiConfig(config), ApiConfigSchema, requestId);
  };
}
