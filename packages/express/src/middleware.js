const { observeRequest } = require("./observer");
const { trackUsage } = require("./usage");
const { createTransport } = require("./transport");

function driftwatchMiddleware(options = {}) {
  const transport = createTransport(options);
  const hitsUrl = options.endpoint?.replace(/\/events$/, "/hits");

  const middleware = (req, res, next) => {
    observeRequest(req, res, { onEvent: transport.send,
      normalizePath: options.normalizePath,
      release: options.release,
    });
    trackUsage(req, res, {
      onHit: (hit) => transport.send(hit, hitsUrl),
      normalizePath: options.normalizePath,
    });
    next();
  };
  middleware.flush = transport.flush;
  middleware.stats = transport.stats;
  return middleware;
}

module.exports = { driftwatchMiddleware };