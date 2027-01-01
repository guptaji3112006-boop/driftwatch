const mongoose = require("mongoose");
const { environmentField } = require("../environments");

const usageSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
  environment: environmentField,
  method: { type: String, required: true },
  path: { type: String, required: true },
  hits: { type: Number, default: 0 },
  lastSeen: Date,
});
usageSchema.index({ projectId: 1, environment: 1, method: 1, path: 1 }, { unique: true });
usageSchema.index({ projectId: 1, environment: 1, lastSeen: 1 }); // the endpoint list

module.exports = mongoose.model("Usage", usageSchema);