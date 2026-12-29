const { mergeItems } = require("./merge");

// Keys that are really data: emails, numbers, UUIDs, long hex IDs
const DATA_KEY = /@|^\d+$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$|^[0-9a-f]{16,}$/i;

function inferSchema(data) {
  if (data === null) return { type: "null" };

  if (Array.isArray(data)) {
    return { type: "array", items: data.map(inferSchema).reduce(mergeItems, null) || {} };
  }

  if (typeof data === "object") {
    const properties = {};
    for (const [key, value] of Object.entries(data)) {
      if (DATA_KEY.test(key)) {
        // All such keys share one optional entry, so the real key is never sent
        properties["*"] = { ...mergeItems(properties["*"], inferSchema(value)), optional: true };
      } else {
        properties[key] = inferSchema(value);
      }
    }
    return { type: "object", properties };
  }

  return { type: typeof data };
}

module.exports = inferSchema;