const mongoose = require("mongoose");

const endpointSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    method: { type: String, required: true },
    path: { type: String, required: true },
    fingerprint: String,
    schemaJson: String,
  },
  { timestamps: true }
);
endpointSchema.index({ projectId: 1, method: 1, path: 1 }, { unique: true });

module.exports = mongoose.model("Endpoint", endpointSchema);