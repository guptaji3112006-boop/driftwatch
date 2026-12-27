const SEVERITY_BY_KIND = {
  field_removed: 'breaking',
  type_changed: 'breaking',
  field_added: 'non-breaking',
};

/**
 * Classifies schema changes by severity (breaking vs non-breaking).
 */
function classifyChanges(changes) {
  return changes.map((change) => ({
    ...change,
    severity: SEVERITY_BY_KIND[change.kind] || 'unknown',
  }));
}

module.exports = { classifyChanges };
