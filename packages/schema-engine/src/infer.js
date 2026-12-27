// Combine the schemas of two array items
function merge(a, b) {
  if (!a) return b;
  if (a.type !== b.type) {
    const types = new Set([...a.type.split("|"), ...b.type.split("|")]);
    return { type: [...types].sort().join("|") };
  }
  if (a.type === "object") {
    const properties = { ...a.properties };
    for (const [key, value] of Object.entries(b.properties)) {
      properties[key] = merge(properties[key], value);
    }
    return { type: "object", properties };
  }
  if (a.type === "array") {
    const items = a.items.type && b.items.type ? merge(a.items, b.items) : a.items.type ? a.items : b.items;
    return { type: "array", items };
  }
  return a;
}

function inferSchema(data) {
  if (data === null) return { type: "null" };

  if (Array.isArray(data)) {
    return { type: "array", items: data.map(inferSchema).reduce(merge, null) || {} };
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