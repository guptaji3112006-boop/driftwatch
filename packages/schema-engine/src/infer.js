function inferSchema(data) {
  if (data === null) {
    return { type: "null" };
  }

  if (Array.isArray(data)) {
    return {
      type: "array",
      items: data.length
        ? inferSchema(data[0])
        : {}
    };
  }

  if (typeof data === "object") {
    const properties = {};

    for (const key of Object.keys(data)) {
      properties[key] = inferSchema(data[key]);
    }

    return {
      type: "object",
      properties
    };
  }

  return {
    type: typeof data
  };
}

module.exports = inferSchema;