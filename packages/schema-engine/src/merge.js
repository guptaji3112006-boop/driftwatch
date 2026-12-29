// A node looks like { type: "number|string", properties, items, optional }

const typesOf = (node) => (node?.type ? node.type.split("|") : []);

// Combines two schemas and records what is new or missing in `next`
function merge(known, next, path = "$", changes = []) {
  if (!known?.type) return { ...next, optional: known?.optional || next?.optional };
  if (!next?.type) return { ...known, optional: known.optional || next?.optional };

  const before = typesOf(known);
  const after = typesOf(next);
  const added = after.filter((t) => !before.includes(t));
  const type = [...new Set([...before, ...after])].sort().join("|");
  const report = (kind, severity, at = path, extra = {}) =>
    changes.push({ kind, severity, path: at, ...extra });

  if (added.includes("null")) {
    report("became_nullable", "warning");
  }
  if (added.some((t) => t !== "null") && before.some((t) => t !== "null")) {
    report("type_changed", "breaking", path, { before: known.type, after: next.type });
  }

  const node = { type, optional: known.optional || next.optional };

  if (known.properties && next.properties) {
    node.properties = {};
    const keys = new Set([...Object.keys(known.properties), ...Object.keys(next.properties)]);

    for (const key of keys) {
      const old = Object.hasOwn(known.properties, key) ? known.properties[key] : null;
      const now = Object.hasOwn(next.properties, key) ? next.properties[key] : null;
      const at = `${path}.${key}`;

      if (!old) {
        report("field_added", "non-breaking", at);
        // Older responses did not have it, so it cannot be required yet
        node.properties[key] = { ...now, optional: true };
      } else if (!now) {
        if (!old.optional) report("field_removed", "breaking", at);
        node.properties[key] = { ...old, optional: true };
      } else {
        if (now.optional && !old.optional) report("field_removed", "breaking", at);
        node.properties[key] = merge(old, now, at, changes);
      }
    }
  } else if (known.properties || next.properties) {
    node.properties = known.properties || next.properties;
  }

  if (known.items || next.items) {
    node.items = merge(known.items, next.items, `${path}[]`, changes);
  }

  return node;
}

// Combines two items of the same array: a key missing from one is optional
function mergeItems(a, b) {
  if (!a) return b;
  const node = merge(a, b);

  if (a.properties && b.properties) {
    for (const key of Object.keys(node.properties)) {
      const both = Object.hasOwn(a.properties, key) && Object.hasOwn(b.properties, key);
      node.properties[key] = both
        ? mergeItems(a.properties[key], b.properties[key])
        : { ...node.properties[key], optional: true };
    }
  }
  if (a.items && b.items && a.items.type && b.items.type) {
    node.items = mergeItems(a.items, b.items);
  }
  return node;
}

module.exports = { merge, mergeItems };