const mongoose = require("mongoose");
const { approveSchema } = require("@nonchalant/driftwatch-schema");
const SchemaVersion = require("../models/SchemaVersion");
const EndpointBaseline = require("../models/EndpointBaseline");
const DriftEvent = require("../models/DriftEvent");

// Changes the status only if the alert is still open, so it is reviewed once
const claim = (id, projectId, status) =>
  DriftEvent.findOneAndUpdate(
    { _id: id, projectId, status: "open", fingerprint: { $exists: true } },
    { status },
    { returnDocument: "after" }
  );

const rejectAlert = (id, projectId) => claim(id, projectId, "rejected");

// Everything happens in one transaction: all of it is saved, or none of it.
// MongoDB runs the function again if another request changed the same records
async function acceptAlert(id, projectId, release) {
  let outcome;
  await mongoose.connection.transaction(async (session) => {
    outcome = null;
    const alert = await DriftEvent.findOneAndUpdate(
      { _id: id, projectId, status: "open", fingerprint: { $exists: true } },
      { status: "accepted", release },
      { returnDocument: "after", session }
    );
    if (!alert) return;

    const { endpointId, baseVersionId } = alert;
    const current = await EndpointBaseline.findOne({ endpointId, activeSchemaVersionId: baseVersionId }).session(session);
    if (!current) {
      // The approved version moved on, so this alert is out of date
      await DriftEvent.updateOne({ _id: id }, { status: "superseded", $unset: { release: 1 } }, { session });
      outcome = { conflict: true };
      return;
    }

    const base = await SchemaVersion.findById(baseVersionId).session(session);
    // Numbers are never reused, even if an older crash left an unused version
    const latest = await SchemaVersion.findOne({ endpointId }).sort({ version: -1 }).session(session);
    const schema = approveSchema(JSON.parse(base.schemaJson), JSON.parse(alert.observedSchemaJson));
    const [version] = await SchemaVersion.create(
      [{
        projectId,
        endpointId,
        version: latest.version + 1,
        schemaJson: JSON.stringify(schema),
        source: release ? "release" : "accepted",
        release,
      }],
      { session }
    );
    await EndpointBaseline.updateOne(
      { _id: current._id },
      { activeSchemaVersionId: version._id, previousSchemaVersionId: baseVersionId },
      { session }
    );
    // Other alerts were compared with the old version
    await DriftEvent.updateMany({ endpointId, baseVersionId, status: "open" }, { status: "superseded" }, { session });
    outcome = { version: version.version };
  });
  return outcome;
}

module.exports = { acceptAlert, rejectAlert };
