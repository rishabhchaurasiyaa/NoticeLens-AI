import {
  ALLOWED_MIME_TYPES,
  ApiConfigSchema,
  AuthModeSchema,
  StorageModeSchema,
  isSafeHttpUrl,
  type ApiConfig,
} from "@noticelens/shared";
import { z } from "zod";

const DEFAULT_PORT = 4000;
const DEFAULT_MAX_UPLOAD_BYTES = 10_485_760;
const DEFAULT_FRONTEND_ORIGIN = "http://localhost:5173";

const IntegerFromEnvSchema = z.preprocess((value) => {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  return value;
}, z.number().int());

const BooleanFromEnvSchema = z.preprocess((value) => {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return value;
}, z.boolean());

export const ApiRuntimeConfigSchema = ApiConfigSchema.extend({
  port: IntegerFromEnvSchema.refine((port) => port >= 1 && port <= 65535, {
    message: "PORT must be an integer between 1 and 65535",
  }),
  frontendOrigin: z.string().trim().refine(isSafeHttpUrl, {
    message: "FRONTEND_ORIGIN must be a valid http:// or https:// URL",
  }),
});

export type ApiRuntimeConfig = z.infer<typeof ApiRuntimeConfigSchema>;

export class ConfigValidationError extends Error {
  public readonly issues: readonly { field: string; message: string }[];

  constructor(issues: readonly { field: string; message: string }[]) {
    super("Invalid backend configuration");
    this.name = "ConfigValidationError";
    this.issues = issues;
  }
}

/**
 * Loads and validates backend runtime configuration from environment variables using safe dev defaults.
 */
export function loadApiRuntimeConfig(env: Record<string, string | undefined> = process.env): ApiRuntimeConfig {
  const rawMaxUpload =
    env.MAX_UPLOAD_BYTES !== undefined && env.MAX_UPLOAD_BYTES.trim() !== ""
      ? IntegerFromEnvSchema.safeParse(env.MAX_UPLOAD_BYTES)
      : { success: true as const, data: DEFAULT_MAX_UPLOAD_BYTES };

  const rawPort =
    env.PORT !== undefined && env.PORT.trim() !== ""
      ? env.PORT.trim()
      : DEFAULT_PORT;

  const rawFrontendOrigin =
    env.FRONTEND_ORIGIN !== undefined && env.FRONTEND_ORIGIN.trim() !== ""
      ? env.FRONTEND_ORIGIN.trim()
      : DEFAULT_FRONTEND_ORIGIN;

  const rawAuthMode =
    env.AUTH_MODE !== undefined && env.AUTH_MODE.trim() !== ""
      ? env.AUTH_MODE.trim()
      : "demo";

  const rawStorageMode =
    env.STORAGE_MODE !== undefined && env.STORAGE_MODE.trim() !== ""
      ? env.STORAGE_MODE.trim()
      : "local";

  const rawDemoAvailable =
    env.DEMO_AVAILABLE !== undefined && env.DEMO_AVAILABLE.trim() !== ""
      ? env.DEMO_AVAILABLE.trim()
      : true;

  const candidate = {
    port: rawPort,
    frontendOrigin: rawFrontendOrigin,
    maxUploadBytes: rawMaxUpload.success ? rawMaxUpload.data : env.MAX_UPLOAD_BYTES,
    allowedMimeTypes: [...ALLOWED_MIME_TYPES],
    authMode: AuthModeSchema.safeParse(rawAuthMode).success ? rawAuthMode : env.AUTH_MODE,
    storageMode: StorageModeSchema.safeParse(rawStorageMode).success
      ? rawStorageMode
      : env.STORAGE_MODE,
    demoAvailable: BooleanFromEnvSchema.safeParse(rawDemoAvailable).success
      ? BooleanFromEnvSchema.parse(rawDemoAvailable)
      : rawDemoAvailable,
  };

  const parsed = ApiRuntimeConfigSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new ConfigValidationError(
      parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "config",
        message: issue.message,
      })),
    );
  }

  return parsed.data;
}

/**
 * Projects public client-safe configuration fields matching `ApiConfigSchema`.
 */
export function toPublicApiConfig(config: ApiRuntimeConfig): ApiConfig {
  return ApiConfigSchema.parse({
    maxUploadBytes: config.maxUploadBytes,
    allowedMimeTypes: config.allowedMimeTypes,
    authMode: config.authMode,
    storageMode: config.storageMode,
    demoAvailable: config.demoAvailable,
  });
}
