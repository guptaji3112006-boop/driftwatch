const mongoose = require("mongoose");

const usageSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
  method: { type: String, required: true },
  path: { type: String, required: true },
  hits: { type: Number, default: 0 },
  lastSeen: Date,
});
usageSchema.index({ projectId: 1, method: 1, path: 1 }, { unique: true });

module.exports = mongoose.model("Usage", usageSchema);