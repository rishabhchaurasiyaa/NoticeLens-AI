import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer as createViteServer, type ViteDevServer } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp, loadApiRuntimeConfig } from "../apps/api/src/index.js";
import { App } from "../apps/web/src/App.js";
import { checkBackendConnectivity } from "../apps/web/src/api/client.js";
import { DiagnosticsPage } from "../apps/web/src/pages/DiagnosticsPage.js";
import webViteConfig from "../apps/web/vite.config.js";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const webRootDir = path.join(rootDir, "apps", "web");

async function findUnusedPort(): Promise<number> {
  return await new Promise((resolve, reject) => {
    const probe = http.createServer();
    probe.listen(0, "127.0.0.1", () => {
      const addr = probe.address() as AddressInfo;
      const port = addr.port;
      probe.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

describe("Frontend-to-backend Vite proxy integration", () => {
  let backendServer: http.Server;
  let viteServer: ViteDevServer;
  let viteBaseUrl = "";

  beforeAll(async () => {
    const app = createApp(loadApiRuntimeConfig({}));
    backendServer = await new Promise<http.Server>((resolve) => {
      const srv = app.listen(0, "127.0.0.1", () => resolve(srv));
    });
    const backendPort = (backendServer.address() as AddressInfo).port;
    const backendUrl = `http://127.0.0.1:${backendPort}`;

    viteServer = await createViteServer({
      root: webRootDir,
      configFile: false,
      plugins: [],
      logLevel: "silent",
      server: {
        host: "127.0.0.1",
        port: 0,
        strictPort: false,
        proxy: {
          "/api": {
            target: backendUrl,
            changeOrigin: true,
          },
          "/health": {
            target: backendUrl,
            changeOrigin: true,
          },
        },
      },
    });
    await viteServer.listen();
    const viteAddress = viteServer.httpServer?.address() as AddressInfo;
    viteBaseUrl = `http://127.0.0.1:${viteAddress.port}`;
  });

  afterAll(async () => {
    await viteServer.close();
    await new Promise<void>((resolve, reject) => {
      backendServer.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it("configures Vite proxy routes for /api and /health targeting localhost:4000", () => {
    const proxy = webViteConfig.server?.proxy;
    expect(proxy?.["/api"]).toMatchObject({
      target: "http://localhost:4000",
      changeOrigin: true,
    });
    expect(proxy?.["/health"]).toMatchObject({
      target: "http://localhost:4000",
      changeOrigin: true,
    });
  });

  it("fetches and validates /health and /api/v1/config through the Vite proxy", async () => {
    const result = await checkBackendConnectivity({ baseUrl: viteBaseUrl });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.health.status).toBe("ok");
      expect(result.health.authMode).toBe("demo");
      expect(result.health.storageMode).toBe("local");
      expect(result.config.maxUploadBytes).toBe(10_485_760);
      expect(result.config.allowedMimeTypes).toEqual([
        "application/pdf",
        "image/png",
        "image/jpeg",
      ]);
      expect(result.healthRequestId.length).toBeGreaterThan(0);
      expect(result.configRequestId.length).toBeGreaterThan(0);
    }
  });

  it("handles an unavailable backend cleanly via both unreachable port and failing proxy", async () => {
    const unusedPort = await findUnusedPort();
    const deadResult = await checkBackendConnectivity({
      baseUrl: `http://127.0.0.1:${unusedPort}`,
    });

    expect(deadResult.ok).toBe(false);
    if (!deadResult.ok) {
      expect(deadResult.errorMessage).toContain("port 4000");
    }

    const proxyToDeadBackend = await createViteServer({
      root: webRootDir,
      configFile: false,
      plugins: [],
      logLevel: "silent",
      server: {
        host: "127.0.0.1",
        port: 0,
        strictPort: false,
        proxy: {
          "/api": { target: `http://127.0.0.1:${unusedPort}`, changeOrigin: true },
          "/health": { target: `http://127.0.0.1:${unusedPort}`, changeOrigin: true },
        },
      },
    });
    await proxyToDeadBackend.listen();
    try {
      const deadViteAddr = proxyToDeadBackend.httpServer?.address() as AddressInfo;
      const proxiedFailure = await checkBackendConnectivity({
        baseUrl: `http://127.0.0.1:${deadViteAddr.port}`,
      });
      expect(proxiedFailure.ok).toBe(false);
      if (!proxiedFailure.ok) {
        expect(proxiedFailure.statusCode).toBeGreaterThanOrEqual(500);
        expect(proxiedFailure.errorMessage).toContain("port 4000");
      }
    } finally {
      await proxyToDeadBackend.close();
    }

    // Verify App and DiagnosticsPage render cleanly in their initial states without crashing
    const appHtml = renderToStaticMarkup(createElement(App));
    expect(appHtml).toContain("NoticeLens AI");
    expect(appHtml).toContain("Welcome to NoticeLens AI");

    const diagHtml = renderToStaticMarkup(createElement(DiagnosticsPage));
    expect(diagHtml).toContain("Local Connectivity Diagnostics");
    expect(diagHtml).toContain("Checking local backend connectivity");
  });

  it("rejects schema-invalid backend payloads gracefully", async () => {
    const invalidServer = http.createServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ data: { unexpected: true }, requestId: "req_bad" }));
    });
    await new Promise<void>((resolve) => invalidServer.listen(0, "127.0.0.1", resolve));
    const addr = invalidServer.address() as AddressInfo;

    try {
      const invalidResult = await checkBackendConnectivity({
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
      expect(invalidResult.ok).toBe(false);
      if (!invalidResult.ok) {
        expect(invalidResult.errorMessage).toContain("failed shared schema validation");
      }
    } finally {
      await new Promise<void>((resolve, reject) => {
        invalidServer.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });
});
