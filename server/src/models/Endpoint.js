const mongoose = require("mongoose");

const endpointSchema = new mongoose.Schema(
  {
    method: { type: String, required: true },
    path: { type: String, required: true },
    fingerprint: String,
    schemaJson: String,
  },
  { timestamps: true }
);
endpointSchema.index({ method: 1, path: 1 }, { unique: true });

module.exports = mongoose.model("Endpoint", endpointSchema);