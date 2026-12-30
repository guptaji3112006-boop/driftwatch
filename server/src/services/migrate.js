const Endpoint = require("../models/Endpoint");
const Usage = require("../models/Usage");
const DriftEvent = require("../models/DriftEvent");

// Indexes from earlier versions that would stop environments sharing a route
const OLD_INDEXES = ["projectId_1_method_1_path_1", "method_1_path_1"];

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
}

module.exports = migrate;
