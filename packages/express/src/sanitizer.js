const DEFAULT_SENSITIVE_KEYS = [
  'password',
  'token',
  'accessToken',
  'refreshToken',
  'secret',
  'apiKey',
  'authorization',
];

/**
 * Recursively redacts sensitive fields from a payload before inspection or transport.
 */
function sanitizePayload(value, sensitiveKeys = DEFAULT_SENSITIVE_KEYS, seen = new WeakSet()) {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => sanitizePayload(item, sensitiveKeys, seen));
  }

  const normalizedKeys = new Set(sensitiveKeys.map((k) => k.toLowerCase()));
  const result = {};

  for (const [key, val] of Object.entries(value)) {
    if (normalizedKeys.has(key.toLowerCase())) {
      result[key] = '[REDACTED]';
    } else {
      result[key] = sanitizePayload(val, sensitiveKeys, seen);
    }
  }

  return result;
}

module.exports = { sanitizePayload, DEFAULT_SENSITIVE_KEYS };
