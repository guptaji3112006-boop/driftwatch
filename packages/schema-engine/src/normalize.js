/**
 * Normalizes a schema by recursively sorting object keys for deterministic output.
 */
function normalizeSchema(schema) {
  if (Array.isArray(schema)) {
    return schema.map(normalizeSchema);
  }

  if (schema && typeof schema === 'object') {
    const sorted = {};
    for (const key of Object.keys(schema).sort()) {
      sorted[key] = normalizeSchema(schema[key]);
    }
    return sorted;
  }

  return schema;
}

module.exports = { normalizeSchema };
