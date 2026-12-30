const { inferSchema } = require("schema-engine");
const { routePath } = require("./routePath");

 
function observeRequest(req, res, { onEvent, normalizePath, release }) {
  const start = Date.now();
  const originalJson = res.json.bind(res);

  res.json = (body) => {
    const response = originalJson(body);

    try {
      if (req.route && res.statusCode >= 200 && res.statusCode < 300) {
        const event = {
          method: req.method,
          path: routePath(req, normalizePath),
          statusCode: res.statusCode,
          durationMs: Date.now() - start,
          release,
          schema: inferSchema(JSON.parse(JSON.stringify(body))),
          timestamp: new Date().toISOString(),
        };
        Promise.resolve(onEvent(event)).catch(() => {});
      }
    } catch {
      // Never break the customer's API
    }

    return response;
  };
}

module.exports = { observeRequest };