import type { Server } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { loadApiRuntimeConfig, type ApiRuntimeConfig } from "./utils/config.js";

export { createApp } from "./app.js";
export {
  ConfigValidationError,
  loadApiRuntimeConfig,
  toPublicApiConfig,
  type ApiRuntimeConfig,
} from "./utils/config.js";
export { AppError } from "./middleware/errorHandler.js";

/**
 * Starts the local HTTP API server on the configured port.
 */
export function startServer(runtimeConfig?: ApiRuntimeConfig): Server {
  const config = runtimeConfig ?? loadApiRuntimeConfig();
  const app = createApp(config);

  const server = app.listen(config.port, () => {
    console.info(
      JSON.stringify({
        level: "info",
        message: "NoticeLens API server listening",
        port: config.port,
        authMode: config.authMode,
        storageMode: config.storageMode,
      }),
    );
  });

  const shutdown = (): void => {
    server.close(() => {
      process.exit(0);
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  return server;
}

function isDirectExecution(): boolean {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  const currentPath = path.resolve(fileURLToPath(import.meta.url));
  const entryPath = path.resolve(entry);
  return process.platform === "win32"
    ? currentPath.toLowerCase() === entryPath.toLowerCase()
    : currentPath === entryPath;
}

if (isDirectExecution()) {
  startServer();
}
