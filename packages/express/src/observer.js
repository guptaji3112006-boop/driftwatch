const { inferSchema } = require("schema-engine");

 
function observeRequest(req, res, { onEvent }) {
  const start = Date.now();
  const originalJson = res.json.bind(res);

  res.json = (body) => {
    const response = originalJson(body);

    try {
      if (req.route && res.statusCode >= 200 && res.statusCode < 300) {
        const event = {
          method: req.method,
          path: `${req.baseUrl}${req.route.path}`,
          statusCode: res.statusCode,
          durationMs: Date.now() - start,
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