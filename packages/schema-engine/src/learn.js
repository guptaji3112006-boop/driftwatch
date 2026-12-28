const { merge } = require("./merge");

// Returns the updated history and only the changes not seen before
function learn(known, current) {
  const changes = [];
  const schema = merge(known, current, "$", changes);
  return { schema, changes };
}

module.exports = { learn };