import Fastify, { type FastifyError, type FastifyInstance } from "fastify";
import type { AppConfig } from "./config.js";

export interface AppOptions {
  config: AppConfig;
  readinessCheck?: () => Promise<boolean>;
}

export function buildApp(options: AppOptions): FastifyInstance {
  const app = Fastify({
    logger: options.config.logLevel === "silent" ? false : {
      level: options.config.logLevel,
      redact: ["req.headers.authorization", "req.headers.cookie", "req.body"],
    },
    requestIdHeader: "x-request-id",
    genReqId: () => cryptoRandomId(),
    bodyLimit: 64 * 1024,
    connectionTimeout: 10_000,
    requestTimeout: 30_000,
  });

  app.addHook("onRequest", async (request, reply) => {
    reply.header("x-request-id", request.id);
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const statusCode = typeof error.statusCode === "number" && error.statusCode >= 400
      ? error.statusCode
      : 500;
    const code = statusCode === 422 ? "VALIDATION_ERROR"
      : statusCode === 404 ? "NOT_FOUND"
      : statusCode === 429 ? "RATE_LIMITED"
      : statusCode === 503 ? "UNAVAILABLE"
      : statusCode >= 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR";

    if (statusCode >= 500) {
      request.log.error({ requestId: request.id, code }, "request failed");
    }

    reply.code(statusCode).send({
      code,
      message: statusCode >= 500 ? "The service is temporarily unavailable" : error.message,
      requestId: request.id,
    });
  });

  app.setNotFoundHandler((request, reply) => {
    reply.code(404).send({
      code: "NOT_FOUND",
      message: "Route not found",
      requestId: request.id,
    });
  });

  app.register(async (api) => {
    api.get("/api/v1/health", { logLevel: "silent" }, async () => ({
      status: "ok",
      service: "404hubspot-api",
    }));

    api.get("/api/v1/ready", { logLevel: "silent" }, async (_request, reply) => {
      const ready = await (options.readinessCheck?.() ?? Promise.resolve(true));
      if (!ready) {
        return reply.code(503).send({
          status: "not-ready",
          dependencies: { available: false },
        });
      }
      return { status: "ready", dependencies: { available: true } };
    });

    api.get("/api/v1/openapi", async () => ({
      openapi: "3.1.0",
      info: { title: "404HubSpot API", version: "1.0.0" },
      paths: {},
    }));
  });

  return app;
}

function cryptoRandomId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
