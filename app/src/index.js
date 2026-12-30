const { createApp } = require("./app");

const PORT = Number(process.env.PORT || 8080);
const app = createApp();

const server = app.listen(PORT, () => {
  console.log(`[cicd-platform-api] listening on port ${PORT} (env=${process.env.APP_ENV || "dev"})`);
});

function shutdown(signal) {
  console.log(`[cicd-platform-api] received ${signal}, draining connections...`);
  server.close(() => {
    console.log("[cicd-platform-api] graceful shutdown complete");
    process.exit(0);
  });

  setTimeout(() => {
    console.error("[cicd-platform-api] forced exit after shutdown timeout");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
