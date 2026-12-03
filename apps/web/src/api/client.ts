import {
  ApiConfigSchema,
  ApiErrorResponseSchema,
  HealthResponseSchema,
  createApiSuccessSchema,
  type ApiConfig,
  type HealthResponse,
} from "@noticelens/shared";
import type { z } from "zod";

const HealthSuccessSchema = createApiSuccessSchema(HealthResponseSchema);
const ConfigSuccessSchema = createApiSuccessSchema(ApiConfigSchema);

export interface BackendConnectivitySuccess {
  ok: true;
  health: HealthResponse;
  healthRequestId: string;
  config: ApiConfig;
  configRequestId: string;
}

export interface BackendConnectivityFailure {
  ok: false;
  errorMessage: string;
  statusCode?: number;
  requestId?: string;
}

export type BackendConnectivityResult =
  | BackendConnectivitySuccess
  | BackendConnectivityFailure;

interface FetchEndpointOptions {
  baseUrl?: string;
  signal?: AbortSignal;
}

async function fetchValidatedEnvelope<T extends z.ZodType>(
  path: string,
  schema: T,
  options: FetchEndpointOptions = {},
): Promise<
  | { ok: true; payload: z.infer<T> }
  | { ok: false; errorMessage: string; statusCode?: number; requestId?: string }
> {
  const url = `${options.baseUrl ?? ""}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
    return {
      ok: false,
      errorMessage: `Unable to reach ${path}. Ensure the local backend is running on port 4000.`,
    };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return {
      ok: false,
      statusCode: response.status,
      errorMessage:
        response.status >= 500
          ? `Backend proxy returned HTTP ${response.status} while requesting ${path}. Ensure the API server is running on port 4000.`
          : `Received non-JSON response (HTTP ${response.status}) from ${path}.`,
    };
  }

  if (!response.ok) {
    const parsedError = ApiErrorResponseSchema.safeParse(body);
    if (parsedError.success) {
      return {
        ok: false,
        statusCode: response.status,
        requestId: parsedError.data.requestId,
        errorMessage: parsedError.data.error.message,
      };
    }
    return {
      ok: false,
      statusCode: response.status,
      errorMessage: `Request to ${path} failed with HTTP ${response.status}.`,
    };
  }

  const parsedSuccess = schema.safeParse(body);
  if (!parsedSuccess.success) {
    return {
      ok: false,
      statusCode: response.status,
      errorMessage: `Response from ${path} failed shared schema validation.`,
    };
  }

  return { ok: true, payload: parsedSuccess.data };
}

/**
 * Queries `/health` and `/api/v1/config` through the Vite proxy (or optional `baseUrl`) and validates both responses.
 */
export async function checkBackendConnectivity(
  options: FetchEndpointOptions = {},
): Promise<BackendConnectivityResult> {
  const [healthRes, configRes] = await Promise.all([
    fetchValidatedEnvelope("/health", HealthSuccessSchema, options),
    fetchValidatedEnvelope("/api/v1/config", ConfigSuccessSchema, options),
  ]);

  if (!healthRes.ok) {
    return healthRes;
  }

  if (!configRes.ok) {
    return configRes;
  }

  return {
    ok: true,
    health: healthRes.payload.data,
    healthRequestId: healthRes.payload.requestId,
    config: configRes.payload.data,
    configRequestId: configRes.payload.requestId,
  };
}
