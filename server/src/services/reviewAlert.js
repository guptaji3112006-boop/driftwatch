const { approveSchema } = require("schema-engine");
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

async function acceptAlert(id, projectId, release) {
  const alert = await claim(id, projectId, "accepted");
  if (!alert) return null;

  const { endpointId, baseVersionId } = alert;
  const point = (versionId) =>
    EndpointBaseline.updateOne(
      { endpointId, activeSchemaVersionId: baseVersionId },
      { activeSchemaVersionId: versionId, previousSchemaVersionId: baseVersionId }
    );
  const supersede = (filter) => DriftEvent.updateMany(filter, { status: "superseded" });

  try {
    const base = await SchemaVersion.findById(baseVersionId);
    const schema = approveSchema(JSON.parse(base.schemaJson), JSON.parse(alert.observedSchemaJson));
    const version = await SchemaVersion.create({
      projectId,
      endpointId,
      version: base.version + 1,
      schemaJson: JSON.stringify(schema),
      source: release ? "release" : "accepted",
      release,
    });
    await point(version._id);
    if (release) await DriftEvent.updateOne({ _id: alert._id }, { release });
    // Other alerts were compared with the old version
    await supersede({ endpointId, baseVersionId, status: "open" });
    return { version: version.version };
  } catch (error) {
    if (error.code !== 11000) {
      await DriftEvent.updateOne({ _id: alert._id }, { status: "open" });
      throw error;
    }
    // Another alert created this version number first
    const base = await SchemaVersion.findById(baseVersionId);
    const winner = await SchemaVersion.findOne({ endpointId, version: base.version + 1 });
    await point(winner._id);
    await supersede({ _id: alert._id });
    return { conflict: true };
  }
}

module.exports = { acceptAlert, rejectAlert };
