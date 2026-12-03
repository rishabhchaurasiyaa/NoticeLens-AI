import cors from "cors";
import express, { type Express } from "express";
import { createConfigHandler } from "./handlers/config.js";
import { createHealthHandler } from "./handlers/health.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { loadApiRuntimeConfig, type ApiRuntimeConfig } from "./utils/config.js";

/**
 * Builds the configured Express application without binding a network port.
 */
export function createApp(runtimeConfig?: ApiRuntimeConfig): Express {
  const config = runtimeConfig ?? loadApiRuntimeConfig();
  const app = express();

  app.disable("x-powered-by");

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  app.use(requestIdMiddleware);

  app.use(
    cors({
      origin: config.frontendOrigin,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "X-Request-Id"],
      exposedHeaders: ["X-Request-Id"],
    }),
  );

  app.use(express.json({ limit: "64kb" }));

  app.get("/health", createHealthHandler(config));
  app.get("/api/v1/config", createConfigHandler(config));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
