const Endpoint = require("../models/Endpoint");
const Usage = require("../models/Usage");
const DriftEvent = require("../models/DriftEvent");
const SchemaVersion = require("../models/SchemaVersion");
const EndpointBaseline = require("../models/EndpointBaseline");
const isValidSchema = require("./validateSchema");

// Indexes from earlier versions that would stop environments sharing a route
const OLD_INDEXES = ["projectId_1_method_1_path_1", "method_1_path_1"];

// Before versioning, the approved schema was stored on the endpoint itself.
// The old fields are only read, never removed
async function restoreSchemas() {
  await SchemaVersion.init();
  await EndpointBaseline.init();
  for await (const old of Endpoint.collection.find({ schemaJson: { $type: "string" } })) {
    const endpointId = old._id;
    const current = await EndpointBaseline.findOne({ endpointId });
    if (current) continue; // newer approvals always win

    let schema;
    try {
      schema = JSON.parse(old.schemaJson);
    } catch {}
    if (!isValidSchema(schema)) {
      console.warn(`Migration: unreadable old schema kept on endpoint ${endpointId}`);
      continue;
    }

    const first = { endpointId, version: 1 };
    const data = { projectId: old.projectId, schemaJson: old.schemaJson, source: "first response" };
    const version = await SchemaVersion.findOneAndUpdate(
      first,
      { $setOnInsert: data },
      { upsert: true, returnDocument: "after" }
    );
    await EndpointBaseline.create({ endpointId, projectId: old.projectId, activeSchemaVersionId: version._id });
  }
}

// Safe to run on every start: data saved before environments becomes Production
async function migrate() {
  for (const model of [Endpoint, Usage, DriftEvent]) {
    await model.collection.updateMany({ environment: { $exists: false } }, { $set: { environment: "production" } });
  }

  for (const model of [Endpoint, Usage]) {
    for (const name of OLD_INDEXES) {
      await model.collection.dropIndex(name).catch((error) => {
        // Already removed, or the collection does not exist yet
        if (!["IndexNotFound", "NamespaceNotFound"].includes(error.codeName)) throw error;
      });
    }
    await model.createIndexes();
  }
  await restoreSchemas();
}

module.exports = migrate;
