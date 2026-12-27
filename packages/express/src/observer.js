const { sanitizePayload } = require('./sanitizer');

/**
 * Wraps an Express request/response pair to observe response metadata and body shape.
 */
function observeRequest(req, res, { sensitiveKeys, onEvent }) {
  const startTime = process.hrtime.bigint();
  const originalJson = res.json.bind(res);

  res.json = (body) => {
    const durationMs = Number(process.hrtime.bigint() - startTime) / 1e6;
    const routePath = req.route
      ? `${req.baseUrl || ''}${req.route.path}`
      : req.originalUrl || req.url;

    const response = originalJson(body);

    if (typeof onEvent === 'function') {
      try {
        const event = {
          method: req.method,
          path: routePath,
          statusCode: res.statusCode,
          durationMs: Math.round(durationMs * 100) / 100,
          responseBody: sanitizePayload(body, sensitiveKeys),
          timestamp: new Date().toISOString(),
        };

        Promise.resolve()
          .then(() => onEvent(event))
          .catch(() => {});
      } catch {
        // Never interrupt the host response if observation fails.
      }
    }

    return response;
  };
}

module.exports = { observeRequest };
