const request = require("supertest");
const { createApp } = require("../src/app");
const { resetMetrics } = require("../src/metrics");

describe("CI/CD Platform Sample Service", () => {
  let app;

  beforeEach(() => {
    resetMetrics();
    app = createApp();
  });

  test("GET /health returns 200 with service metadata", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.service).toBe("cicd-platform-api");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  test("GET /ready returns readiness state", async () => {
    const res = await request(app).get("/ready");
    expect(res.status).toBe(200);
    expect(res.body.ready).toBe(true);
  });

  test("GET /api/info returns deployment metadata", async () => {
    const res = await request(app).get("/api/info");
    expect(res.status).toBe(200);
    expect(res.body.deploymentStrategy).toMatch(/rolling zero-downtime/i);
  });

  test("GET /metrics exposes Prometheus text format", async () => {
    await request(app).get("/health");
    const res = await request(app).get("/metrics");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/plain");
    expect(res.text).toContain("app_http_requests_total 1");
  });

  test("unknown route returns 404 JSON error", async () => {
    const res = await request(app).get("/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Not found");
  });
});
