const typesOf = (node) => (node?.type ? node.type.split("|") : []);

// Builds the next approved schema when a person accepts an observed response
function approveSchema(approved, observed) {
  if (!observed?.type) return approved;
  if (!approved?.type) return observed;

  const before = typesOf(approved);
  let types = typesOf(observed);
  // A response holding only null does not mean the old type is gone
  if (types.every((t) => t === "null")) types = [...before, "null"];
  else if (before.includes("null")) types = [...types, "null"];

  const node = { type: [...new Set(types)].sort().join("|") };
  if (approved.optional || observed.optional) node.optional = true;

  const allows = (type) => node.type.split("|").includes(type);
  if (approved.properties && observed.properties) {
    node.properties = {};
    const keys = new Set([...Object.keys(approved.properties), ...Object.keys(observed.properties)]);

    for (const key of keys) {
      const old = Object.hasOwn(approved.properties, key) ? approved.properties[key] : null;
      const now = Object.hasOwn(observed.properties, key) ? observed.properties[key] : null;

      // A missing field stays known but optional, so it can come back quietly
      if (!now) node.properties[key] = { ...old, optional: true };
      // A field new in the accepted response was missing before, so it stays optional
      else node.properties[key] = old ? approveSchema(old, now) : { ...now, optional: true };
    }
  } else if (allows("object") && (approved.properties || observed.properties)) {
    node.properties = observed.properties || approved.properties;
  }

  if (allows("array") && (approved.items || observed.items)) {
    node.items = approveSchema(approved.items || {}, observed.items || {});
  }

  return node;
}

module.exports = { approveSchema };
