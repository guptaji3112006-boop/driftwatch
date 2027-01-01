const mongoose = require("mongoose");
const { environmentField } = require("../environments");

// One alert per distinct difference from an approved version
const driftEventSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    endpointId: { type: mongoose.Schema.Types.ObjectId, ref: "Endpoint" },
    baseVersionId: { type: mongoose.Schema.Types.ObjectId, ref: "SchemaVersion" },
    fingerprint: String,
    environment: environmentField,
    method: String,
    path: String,
    changes: [mongoose.Schema.Types.Mixed],
    observedSchemaJson: String,
    status: { type: String, enum: ["open", "accepted", "rejected", "superseded"], default: "open" },
    count: Number,
    release: String, // set when a declared release accepted it
    releaseHits: mongoose.Schema.Types.Mixed, // matching responses per release
    lastSeenAt: Date,
  },
  { timestamps: true }
);
// Partial, so alerts saved before versioning do not collide
driftEventSchema.index(
  { endpointId: 1, baseVersionId: 1, fingerprint: 1 },
  { unique: true, partialFilterExpression: { fingerprint: { $exists: true } } }
);
driftEventSchema.index({ projectId: 1, environment: 1, lastSeenAt: -1 });

module.exports = mongoose.model("DriftEvent", driftEventSchema);
