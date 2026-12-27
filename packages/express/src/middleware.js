const { observeRequest } = require('./observer');
const { createTransport } = require('./transport');

/**
 * Express middleware that captures endpoint usage and response payloads for DriftWatch.
 */
function driftwatchMiddleware(options = {}) {
  const { endpoint, apiKey, sensitiveKeys, onEvent, onError } = options;
  const transport = createTransport({ endpoint, apiKey, onError });

  return (req, res, next) => {
    observeRequest(req, res, {
      sensitiveKeys,
      onEvent: (event) => {
        if (typeof onEvent === 'function') {
          onEvent(event);
        }
        return transport.send(event);
      },
    });

    next();
  };
}

module.exports = { driftwatchMiddleware };
