/**
 * Compares a baseline schema against a current schema and returns a list of changes.
 */
function compareSchemas(baseline, current, path = "$") {
  const changes = [];

  if (!baseline?.type || !current?.type) {
    return changes;
  }

  if (baseline.type !== current.type) {
    changes.push({
      kind: "type_changed",
      path,
      before: baseline.type,
      after: current.type,
    });
    return changes;
  }

  if (baseline.type === "object") {
    const baseProps = baseline.properties || {};
    const currProps = current.properties || {};
    const keys = new Set([
      ...Object.keys(baseProps),
      ...Object.keys(currProps),
    ]);

    for (const key of keys) {
      const nextPath = `${path}.${key}`;
      if (!(key in currProps)) {
        changes.push({
          kind: "field_removed",
          path: nextPath,
          before: baseProps[key].type,
        });
      } else if (!(key in baseProps)) {
        changes.push({
          kind: "field_added",
          path: nextPath,
          after: currProps[key].type,
        });
      } else {
        changes.push(
          ...compareSchemas(baseProps[key], currProps[key], nextPath),
        );
      }
    }
  } else if (baseline.type === "array") {
    changes.push(...compareSchemas(baseline.items, current.items, `${path}[]`));
  }

  return changes;
}

module.exports = { compareSchemas };
