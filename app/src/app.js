const express = require("express");
const helmet = require("helmet");
const { recordRequest, renderPrometheusMetrics } = require("./metrics");

function createApp() {
  const app = express();
  const environment = process.env.APP_ENV || "dev";
  const version = process.env.APP_VERSION || "1.0.0";

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(express.json({ limit: "256kb" }));

  // Lightweight request logging + metrics instrumentation
  app.use((req, res, next) => {
    const started = Date.now();
    res.on("finish", () => {
      const durationMs = Date.now() - started;
      recordRequest(req.route ? req.route.path : req.path, res.statusCode, durationMs);
    });
    next();
  });

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "cicd-platform-api",
      environment,
      version,
      uptimeSeconds: Math.floor(process.uptime())
    });
  });

  app.get("/ready", (_req, res) => {
    res.status(200).json({
      ready: true,
      environment
    });
  });

  app.get("/api/info", (_req, res) => {
    res.status(200).json({
      service: "Enterprise CI/CD & Cloud Deployment Platform",
      environment,
      version,
      commitSha: process.env.GIT_SHA || "local-dev",
      deploymentStrategy: "AWS ECS rolling zero-downtime (100% min / 200% max)"
    });
  });

  app.get("/metrics", (_req, res) => {
    res.set("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
    res.status(200).send(renderPrometheusMetrics());
  });

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}

module.exports = { createApp };
