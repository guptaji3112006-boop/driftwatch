const { inferSchema } = require("@nonchalant/driftwatch-schema");
const { routePath } = require("./routePath");

 
function observeRequest(req, res, { onEvent, normalizePath, release }) {
  const start = Date.now();
  const originalJson = res.json.bind(res);

  res.json = (body) => {
    // Read this first: for a browser refresh, Express turns 200 into 304 while sending
    const status = res.statusCode;
    const response = originalJson(body);

    try {
      if (req.route && status >= 200 && status < 300) {
        const event = {
          method: req.method,
          path: routePath(req, normalizePath),
          statusCode: status,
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