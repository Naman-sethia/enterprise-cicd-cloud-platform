const counters = {
  requestsTotal: 0,
  errorsTotal: 0
};

const routeDurationsMs = new Map();

function recordRequest(route, statusCode, durationMs) {
  counters.requestsTotal += 1;
  if (statusCode >= 500) {
    counters.errorsTotal += 1;
  }

  const key = route || "unknown";
  const current = routeDurationsMs.get(key) || { count: 0, sumMs: 0 };
  current.count += 1;
  current.sumMs += durationMs;
  routeDurationsMs.set(key, current);
}

function renderPrometheusMetrics() {
  const lines = [
    "# HELP app_http_requests_total Total HTTP requests processed",
    "# TYPE app_http_requests_total counter",
    `app_http_requests_total ${counters.requestsTotal}`,
    "# HELP app_http_errors_total Total HTTP 5xx responses",
    "# TYPE app_http_errors_total counter",
    `app_http_errors_total ${counters.errorsTotal}`,
    "# HELP app_process_uptime_seconds Process uptime in seconds",
    "# TYPE app_process_uptime_seconds gauge",
    `app_process_uptime_seconds ${Math.floor(process.uptime())}`
  ];

  for (const [route, stats] of routeDurationsMs.entries()) {
    const avgMs = stats.count > 0 ? (stats.sumMs / stats.count).toFixed(2) : "0.00";
    const safeRoute = route.replace(/"/g, '\\"');
    lines.push(`app_http_request_duration_avg_ms{route="${safeRoute}"} ${avgMs}`);
  }

  return `${lines.join("\n")}\n`;
}

function resetMetrics() {
  counters.requestsTotal = 0;
  counters.errorsTotal = 0;
  routeDurationsMs.clear();
}

module.exports = {
  recordRequest,
  renderPrometheusMetrics,
  resetMetrics
};
