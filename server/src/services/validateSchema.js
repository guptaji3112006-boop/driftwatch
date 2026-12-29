const TYPES = ["string", "number", "boolean", "object", "array", "null"];
const MAX_DEPTH = 30;

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// Checks every level, so bad input gets a 400 instead of crashing the comparison
function isValidSchema(node, depth = 0) {
  if (depth > MAX_DEPTH || !isPlainObject(node) || typeof node.type !== "string") return false;
  if (!node.type.split("|").every((type) => TYPES.includes(type))) return false;

  if (node.properties !== undefined) {
    if (!isPlainObject(node.properties)) return false;
    if (!Object.values(node.properties).every((child) => isValidSchema(child, depth + 1))) return false;
  }

  if (node.items !== undefined) {
    if (!isPlainObject(node.items)) return false;
    // An empty array has items: {}
    if (Object.keys(node.items).length && !isValidSchema(node.items, depth + 1)) return false;
  }
  return true;
}

module.exports = isValidSchema;
