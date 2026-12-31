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

// The alert is marked accepted last. If the server stops midway it stays open,
// and accepting again repairs the baseline
async function acceptAlert(id, projectId, release) {
  const alert = await DriftEvent.findOne({ _id: id, projectId, status: "open", fingerprint: { $exists: true } });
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
    await DriftEvent.updateOne({ _id: alert._id }, { status: "accepted", release });
    // Other alerts were compared with the old version
    await supersede({ endpointId, baseVersionId, status: "open", _id: { $ne: alert._id } });
    return { version: version.version };
  } catch (error) {
    if (error.code !== 11000) throw error;
    // Another alert created this version number first
    const base = await SchemaVersion.findById(baseVersionId);
    const winner = await SchemaVersion.findOne({ endpointId, version: base.version + 1 });
    await point(winner._id);
    await supersede({ _id: alert._id, status: "open" });
    return { conflict: true };
  }
}

module.exports = { acceptAlert, rejectAlert };
