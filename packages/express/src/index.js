const { driftwatchMiddleware } = require('./middleware');
const { observeRequest } = require('./observer');
const { sanitizePayload, DEFAULT_SENSITIVE_KEYS } = require('./sanitizer');
const { createTransport } = require('./transport');

module.exports = {
  driftwatchMiddleware,
  observeRequest,
  sanitizePayload,
  DEFAULT_SENSITIVE_KEYS,
  createTransport,
};
