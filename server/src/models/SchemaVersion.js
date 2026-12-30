const mongoose = require("mongoose");

// Approved schemas. A saved version is never edited
const schemaVersionSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    endpointId: { type: mongoose.Schema.Types.ObjectId, ref: "Endpoint", required: true },
    version: { type: Number, required: true },
    schemaJson: { type: String, required: true },
    source: { type: String, enum: ["first response", "accepted", "release"], required: true },
    release: String,
  },
  { timestamps: true }
);
schemaVersionSchema.index({ endpointId: 1, version: 1 }, { unique: true });

module.exports = mongoose.model("SchemaVersion", schemaVersionSchema);
