const { ENVIRONMENTS } = require("../environments");

const KINDS = ["type_changed", "field_added", "field_removed", "became_nullable", "items_added"];

const isName = (value) => typeof value === "string" && /^[\w.-]{1,60}$/.test(value);
const isText = (value) => typeof value === "string" && value.length > 0 && value.length <= 300;

// Returns an error message, or null when the list is valid
function checkRelease({ release, environment, changes } = {}) {
  if (!isName(release)) return "release must be 1 to 60 letters, numbers, dots or dashes";
  if (!ENVIRONMENTS.includes(environment)) return "environment must be development, staging or production";
  if (!Array.isArray(changes) || !changes.length || changes.length > 100) {
    return "changes must list 1 to 100 items";
  }

  for (const change of changes) {
    const kind = change?.kind || "type_changed";
    if (!KINDS.includes(kind) || !isText(change?.endpoint) || !isText(change?.path)) {
      return "each change needs an endpoint, a path and a known kind";
    }
    if (kind === "type_changed" && !(isText(change.from) && isText(change.to))) {
      return "type_changed needs from and to";
    }
    if (kind === "field_added" && !isText(change.to)) return "field_added needs to (the new type)";
  }
  return null;
}

// True only if every observed change was declared exactly
function isDeclared(release, method, path, changes) {
  const endpoint = `${method} ${path}`;

  return changes.every((seen) =>
    release.changes.some(
      (plan) =>
        plan.endpoint === endpoint &&
        plan.path === seen.path &&
        (plan.kind || "type_changed") === seen.kind &&
        (seen.kind !== "type_changed" || (plan.from === seen.before && plan.to === seen.after)) &&
        (seen.kind !== "field_added" || plan.to === seen.after)
    )
  );
}

module.exports = { checkRelease, isDeclared, isName };
