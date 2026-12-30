const typesOf = (node) => (node?.type ? node.type.split("|") : []);

// How an observed response differs from the approved schema
function diffSchemas(approved, observed, path = "$", changes = []) {
  // An empty array tells us nothing about its items
  if (!observed?.type) return changes;

  const allowed = typesOf(approved);
  const added = typesOf(observed).filter((t) => !allowed.includes(t));

  if (added.includes("null")) {
    changes.push({ kind: "became_nullable", severity: "warning", path });
  }
  if (added.some((t) => t !== "null")) {
    // If only null was ever approved, the real type was unknown
    const severity = allowed.every((t) => t === "null") ? "warning" : "breaking";
    changes.push({ kind: "type_changed", severity, path, before: approved.type, after: observed.type });
  }

  if (approved.properties && observed.properties) {
    const has = (node, key) => Object.hasOwn(node.properties, key);

    for (const key of Object.keys(approved.properties)) {
      const old = approved.properties[key];
      const at = `${path}.${key}`;
      if (!old.optional && (!has(observed, key) || observed.properties[key].optional)) {
        changes.push({ kind: "field_removed", severity: "breaking", path: at });
      }
      if (has(observed, key)) diffSchemas(old, observed.properties[key], at, changes);
    }
    for (const key of Object.keys(observed.properties)) {
      if (!has(approved, key)) {
        changes.push({
          kind: "field_added",
          severity: "non-breaking",
          path: `${path}.${key}`,
          after: observed.properties[key].type,
        });
      }
    }
  }

  if (observed.items?.type) {
    if (approved.items?.type) {
      diffSchemas(approved.items, observed.items, `${path}[]`, changes);
    } else if (approved.items) {
      changes.push({ kind: "items_added", severity: "non-breaking", path: `${path}[]` });
    }
  }

  return changes;
}

module.exports = { diffSchemas };
