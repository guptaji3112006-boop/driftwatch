const { diffSchemas, fingerprintSchema } = require("@nonchalant/driftwatch-schema");
const Endpoint = require("../models/Endpoint");
const SchemaVersion = require("../models/SchemaVersion");
const EndpointBaseline = require("../models/EndpointBaseline");
const DriftEvent = require("../models/DriftEvent");
const Release = require("../models/Release");
const { isDeclared } = require("./releaseRules");
const { acceptAlert } = require("./reviewAlert");

// Two requests can try to create the same record. The loser simply tries again
const retryOnDuplicate = (run) =>
  run().catch((error) => {
    if (error.code !== 11000) throw error;
    return run();
  });

async function getBaseline(projectId, endpointId, schema) {
  const existing = await EndpointBaseline.findOne({ endpointId });
  if (existing) return { baseline: existing, created: false };

  let created = true;
  const first = { endpointId, version: 1 };
  let version;
  try {
    version = await SchemaVersion.create({
      ...first,
      projectId,
      schemaJson: JSON.stringify(schema),
      source: "first response",
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    created = false;
    version = await SchemaVersion.findOne(first);
  }

  const baseline = await retryOnDuplicate(() =>
    EndpointBaseline.findOneAndUpdate(
      { endpointId },
      { $setOnInsert: { projectId, activeSchemaVersionId: version._id } },
      { upsert: true, returnDocument: "after" }
    )
  );
  return { baseline, created };
}

// Compares a response with the approved version. It never changes that version
async function recordSchema({ projectId, environment, method, path, schema, release }) {
  const route = { projectId, environment, method, path };
  const endpoint = await retryOnDuplicate(() =>
    Endpoint.findOneAndUpdate(route, { $setOnInsert: route }, { upsert: true, returnDocument: "after" })
  );

  const { baseline, created } = await getBaseline(projectId, endpoint._id, schema);
  if (created) return { result: "baseline saved" };

  const approved = await SchemaVersion.findById(baseline.activeSchemaVersionId);
  const changes = diffSchemas(JSON.parse(approved.schemaJson), schema);
  if (!changes.length) return { result: "matches baseline" };

  // The same differences always give the same fingerprint, so repeats group together
  changes.sort((a, b) => `${a.path} ${a.kind}`.localeCompare(`${b.path} ${b.kind}`));
  const identity = {
    endpointId: endpoint._id,
    baseVersionId: approved._id,
    fingerprint: fingerprintSchema(changes),
  };

  await retryOnDuplicate(() =>
    DriftEvent.updateOne(
      identity,
      {
        $setOnInsert: { ...route, changes, observedSchemaJson: JSON.stringify(schema), status: "open" },
        $inc: { count: 1 },
        $set: { lastSeenAt: new Date() },
      },
      { upsert: true }
    )
  );
  // Accept automatically only if this release declared every one of the changes
  const plan = release && (await Release.findOne({ projectId, environment, name: release }));
  if (plan && isDeclared(plan, method, path, changes)) {
    const alert = await DriftEvent.findOne(identity);
    // A change someone already rejected stays rejected
    const accepted = await acceptAlert(alert._id, projectId, release);
    if (accepted?.version) return { result: "accepted by release", changes };
  }

  return { result: "differs from baseline", changes };
}

module.exports = recordSchema;
