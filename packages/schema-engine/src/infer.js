const { mergeItems } = require("./merge");

function inferSchema(data) {
  if (data === null) return { type: "null" };

  if (Array.isArray(data)) {
    return { type: "array", items: data.map(inferSchema).reduce(mergeItems, null) || {} };
  }

  if (typeof data === "object") {
    const properties = {};
    for (const [key, value] of Object.entries(data)) {
      properties[key] = inferSchema(value);
    }
    return { type: "object", properties };
  }

  return { type: typeof data };
}

module.exports = inferSchema;