// Pure helpers for comparing schemas. Paths use the backend format:
// "$" is the root, ".name" is a field and "[]" is an array item.

// Lists every node of a schema by its full path
export function flattenSchema(node, path = "$", out = new Map()) {
  if (!node?.type) return out;
  out.set(path, { type: node.type, optional: Boolean(node.optional) });
  for (const [key, child] of Object.entries(node.properties || {})) {
    flattenSchema(child, `${path}.${key}`, out);
  }
  if (node.items) flattenSchema(node.items, `${path}[]`, out);
  return out;
}

// Compares the approved schema with an observed one, row by row
export function diffSchemas(approved, observed) {
  const before = flattenSchema(approved);
  const after = flattenSchema(observed);
  const rows = [];

  for (const [path, old] of before) {
    const now = after.get(path);
    // Same rule as the backend: a required field that is missing or made optional is removed
    const removed = !now || (now.optional && !old.optional);
    if (removed && !old.optional) {
      rows.push({ path, status: "removed", before: old.type, after: now?.type ?? null });
    } else if (!now) {
      rows.push({ path, status: "same", before: old.type, after: null });
    } else if (old.type !== now.type) {
      rows.push({ path, status: "modified", before: old.type, after: now.type });
    } else {
      rows.push({ path, status: "same", before: old.type, after: now.type });
    }
  }

  for (const [path, now] of after) {
    if (!before.has(path)) rows.push({ path, status: "added", before: null, after: now.type });
  }

  return rows.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

export function summarise(rows) {
  const count = (status) => rows.filter((r) => r.status === status).length;
  return { added: count("added"), removed: count("removed"), modified: count("modified") };
}

// The object or array that directly contains this path, e.g. "$[].price" -> "$[]"
export function parentPath(path) {
  if (path === "$") return null;
  if (path.endsWith("[]")) return path.slice(0, -2) || "$";
  const index = path.lastIndexOf(".");
  return index > 0 ? path.slice(0, index) : "$";
}

// The nearest enclosing array, e.g. "$.items[].id" -> "$.items", or null outside arrays
export function arrayLocation(path) {
  const index = path.lastIndexOf("[]");
  return index === -1 ? null : path.slice(0, index) || "$";
}
