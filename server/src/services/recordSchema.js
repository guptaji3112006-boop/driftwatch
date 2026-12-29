const { learn } = require("schema-engine");
const Endpoint = require("../models/Endpoint");
const DriftEvent = require("../models/DriftEvent");

const MAX_ATTEMPTS = 20;

// Safe when requests for the same route arrive together: a write succeeds
// only if nobody changed the endpoint since we read it, otherwise we retry
async function recordSchema({ projectId, method, path, schema }) {
  const route = { projectId, method, path };

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const endpoint = await Endpoint.findOne(route);

    if (!endpoint) {
      try {
        await Endpoint.create({ ...route, schemaJson: JSON.stringify(schema) });
        return { result: "baseline saved" };
      } catch (error) {
        if (error.code === 11000) continue; // another request created it first
        throw error;
      }
    }

    const history = learn(JSON.parse(endpoint.schemaJson), schema);
    const schemaJson = JSON.stringify(history.schema);
    if (schemaJson === endpoint.schemaJson) return { result: "no change" };

    const { modifiedCount } = await Endpoint.updateOne(
      { _id: endpoint._id, schemaJson: endpoint.schemaJson },
      { $set: { schemaJson } }
    );
    if (!modifiedCount) continue; // someone else saved first: compare again

    // Only the request that saved the change creates the alert
    if (history.changes.length) {
      await DriftEvent.create({ ...route, changes: history.changes });
    }
    return { result: "updated", changes: history.changes };
  }

  throw new Error(`Could not save schema for ${method} ${path}`);
}

module.exports = recordSchema;