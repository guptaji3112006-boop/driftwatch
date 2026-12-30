const mongoose = require("mongoose");
const { environmentField } = require("../environments");

const endpointSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    environment: environmentField,
    method: { type: String, required: true },
    path: { type: String, required: true },
  },
  { timestamps: true }
);
endpointSchema.index({ projectId: 1, environment: 1, method: 1, path: 1 }, { unique: true });

module.exports = mongoose.model("Endpoint", endpointSchema);
