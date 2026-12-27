const crypto = require('crypto');
const { normalizeSchema } = require('./normalize');

/**
 * Computes a deterministic SHA-256 fingerprint for a schema.
 */
function fingerprintSchema(schema) {
  const normalized = normalizeSchema(schema);
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(normalized))
    .digest('hex');
}

module.exports = { fingerprintSchema };
