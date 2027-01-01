const { randomUUID } = require("crypto");

// One JSON line per API request. Bodies, headers and query strings are left out
function requestLog(req, res, next) {
  if (!req.path.startsWith("/api")) return next();

  const start = Date.now();
  req.id = randomUUID();
  res.set("X-Request-Id", req.id);

  res.on("finish", () => {
    const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";
    console.log(
      JSON.stringify({
        level,
        time: new Date().toISOString(),
        requestId: req.id,
        method: req.method,
        // The route pattern, so IDs do not fill the logs
        route: req.route ? req.baseUrl + req.route.path : "unmatched",
        status: res.statusCode,
        ms: Date.now() - start,
      })
    );
  });
  next();
}

module.exports = requestLog;
