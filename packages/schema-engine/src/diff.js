const typesOf = (node) => (node?.type ? node.type.split("|") : []);

// How an observed response differs from the approved schema
function diffSchemas(approved, observed, path = "$", changes = []) {
  // An empty array tells us nothing about its items
  if (!observed?.type) return changes;

  const allowed = typesOf(approved);
  const seen = typesOf(observed);

  if (seen.includes("null") && !allowed.includes("null")) {
    changes.push({ kind: "became_nullable", severity: "warning", path });
  }

  // Null is handled above. The other types must match exactly, so an approved
  // "number|string" cannot hide a change to only "string"
  const before = allowed.filter((t) => t !== "null");
  const after = seen.filter((t) => t !== "null");
  const same = before.length === after.length && after.every((t) => before.includes(t));

  if (after.length && !same) {
    // If only null was ever approved, the real type was unknown
    const severity = before.length ? "breaking" : "warning";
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

// Fields that became required or optional. Reported for review only: becoming
// required is safe, so it never raises an alert by itself
function requirementChanges(approved, observed, path = "$", out = []) {
  if (approved?.properties && observed?.properties) {
    for (const [key, old] of Object.entries(approved.properties)) {
      const now = observed.properties[key];
      if (!now) continue;
      const at = `${path}.${key}`;
      if (old.optional && !now.optional) out.push({ path: at, change: "became_required" });
      if (!old.optional && now.optional) out.push({ path: at, change: "became_optional" });
      requirementChanges(old, now, at, out);
    }
  }
  if (approved?.items?.type && observed?.items?.type) {
    requirementChanges(approved.items, observed.items, `${path}[]`, out);
  }
  return out;
}

module.exports = { diffSchemas, requirementChanges };
