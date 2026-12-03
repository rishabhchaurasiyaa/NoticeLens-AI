import type { AddressInfo } from "node:net";
import {
  ApiConfigSchema,
  ApiErrorResponseSchema,
  HealthResponseSchema,
  createApiSuccessSchema,
} from "@noticelens/shared";
import express from "express";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { ConfigValidationError, loadApiRuntimeConfig } from "./utils/config.js";

const HealthEnvelopeSchema = createApiSuccessSchema(HealthResponseSchema);
const ConfigEnvelopeSchema = createApiSuccessSchema(ApiConfigSchema);

async function startTestServer(app: express.Express) {
  return await new Promise<{ baseUrl: string; close: () => Promise<void> }>((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const address = server.address() as AddressInfo;
      resolve({
        baseUrl: `http://127.0.0.1:${address.port}`,
        close: () =>
          new Promise<void>((closeResolve, closeReject) => {
            server.close((err) => (err ? closeReject(err) : closeResolve()));
          }),
      });
    });
  });
}

describe("Backend configuration validation", () => {
  it("loads safe local defaults when optional environment variables are omitted", () => {
    const config = loadApiRuntimeConfig({});

    expect(config).toEqual({
      port: 4000,
      frontendOrigin: "http://localhost:5173",
      maxUploadBytes: 10_485_760,
      allowedMimeTypes: ["application/pdf", "image/png", "image/jpeg"],
      authMode: "demo",
      storageMode: "local",
      demoAvailable: true,
    });
  });

  it("rejects invalid port, upload limit, mode enums, and frontend origin", () => {
    expect(() => loadApiRuntimeConfig({ PORT: "70000" })).toThrow(ConfigValidationError);
    expect(() => loadApiRuntimeConfig({ PORT: "abc" })).toThrow(ConfigValidationError);
    expect(() => loadApiRuntimeConfig({ MAX_UPLOAD_BYTES: "-5" })).toThrow(ConfigValidationError);
    expect(() => loadApiRuntimeConfig({ MAX_UPLOAD_BYTES: "ten-mb" })).toThrow(
      ConfigValidationError,
    );
    expect(() => loadApiRuntimeConfig({ AUTH_MODE: "invalid" })).toThrow(ConfigValidationError);
    expect(() => loadApiRuntimeConfig({ STORAGE_MODE: "ftp" })).toThrow(ConfigValidationError);
    expect(() => loadApiRuntimeConfig({ FRONTEND_ORIGIN: "javascript:alert(1)" })).toThrow(
      ConfigValidationError,
    );
    expect(() => loadApiRuntimeConfig({ DEMO_AVAILABLE: "maybe" })).toThrow(ConfigValidationError);
  });
});

describe("Backend Express API integration", () => {
  let baseUrl = "";
  let closeServer: () => Promise<void>;

  beforeAll(async () => {
    const app = createApp(loadApiRuntimeConfig({}));
    const started = await startTestServer(app);
    baseUrl = started.baseUrl;
    closeServer = started.close;
  });

  afterAll(async () => {
    await closeServer();
  });

  it("serves GET /health conforming to HealthResponseSchema with requestId", async () => {
    const res = await fetch(`${baseUrl}/health`);
    const body = (await res.json()) as unknown;

    expect(res.status).toBe(200);
    expect(res.headers.get("x-powered-by")).toBeNull();
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");

    const parsed = HealthEnvelopeSchema.parse(body);
    expect(parsed.data.status).toBe("ok");
    expect(parsed.data.authMode).toBe("demo");
    expect(parsed.data.storageMode).toBe("local");
    expect(res.headers.get("x-request-id")).toBe(parsed.requestId);
  });

  it("serves GET /api/v1/config conforming to ApiConfigSchema and restricted CORS", async () => {
    const res = await fetch(`${baseUrl}/api/v1/config`, {
      headers: {
        Origin: "http://localhost:5173",
        "X-Request-Id": "req_client_check_01",
      },
    });
    const body = (await res.json()) as unknown;

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");

    const parsed = ConfigEnvelopeSchema.parse(body);
    expect(parsed.requestId).toBe("req_client_check_01");
    expect(parsed.data).toEqual({
      maxUploadBytes: 10_485_760,
      allowedMimeTypes: ["application/pdf", "image/png", "image/jpeg"],
      authMode: "demo",
      storageMode: "local",
      demoAvailable: true,
    });
  });

  it("returns standard ApiErrorResponse payloads for 404 and unhandled errors without leaking stacks", async () => {
    const notFoundRes = await fetch(`${baseUrl}/api/v1/nonexistent`);
    const notFoundBody = (await notFoundRes.json()) as unknown;

    expect(notFoundRes.status).toBe(404);
    const parsedNotFound = ApiErrorResponseSchema.parse(notFoundBody);
    expect(parsedNotFound.error.code).toBe("NOT_FOUND");
    expect(parsedNotFound.requestId).toBe(notFoundRes.headers.get("x-request-id"));

    const faultyApp = express();
    faultyApp.use(requestIdMiddleware);
    faultyApp.get("/boom", () => {
      throw new Error("SECRET_INTERNAL_TOKEN_LEAK");
    });
    faultyApp.use(notFoundHandler);
    faultyApp.use(errorHandler);

    const originalError = console.error;
    console.error = () => undefined;
    const startedFaulty = await startTestServer(faultyApp);
    try {
      const errRes = await fetch(`${startedFaulty.baseUrl}/boom`);
      const errText = await errRes.text();
      expect(errRes.status).toBe(500);
      expect(errText).not.toContain("SECRET_INTERNAL_TOKEN_LEAK");
      expect(errText).not.toContain("at ");

      const parsedErr = ApiErrorResponseSchema.parse(JSON.parse(errText));
      expect(parsedErr.error.code).toBe("INTERNAL_ERROR");
    } finally {
      console.error = originalError;
      await startedFaulty.close();
    }
  });
});
