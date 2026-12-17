import assert from "node:assert/strict";
import test from "node:test";
import { buildApp } from "../src/app.js";

const config = { host: "127.0.0.1", port: 3001, logLevel: "silent" as const };

test("health reports liveness", async () => {
  const app = buildApp({ config });
  const response = await app.inject({ method: "GET", url: "/api/v1/health" });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: "ok", service: "404hubspot-api" });
  await app.close();
});

test("ready reports dependency failure", async () => {
  const app = buildApp({ config, readinessCheck: async () => false });
  const response = await app.inject({ method: "GET", url: "/api/v1/ready" });
  assert.equal(response.statusCode, 503);
  assert.equal(response.json().status, "not-ready");
  await app.close();
});

test("unknown routes use the redacted API error shape", async () => {
  const app = buildApp({ config });
  const response = await app.inject({ method: "GET", url: "/api/v1/missing" });
  assert.equal(response.statusCode, 404);
  const body = response.json();
  assert.equal(body.code, "NOT_FOUND");
  assert.equal(body.message, "Route not found");
  assert.equal(typeof body.requestId, "string");
  await app.close();
});

test("request IDs are accepted and returned", async () => {
  const app = buildApp({ config });
  const response = await app.inject({
    method: "GET",
    url: "/api/v1/health",
    headers: { "x-request-id": "test-request-17" },
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers["x-request-id"], "test-request-17");
  await app.close();
});
