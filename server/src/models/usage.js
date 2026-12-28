const mongoose = require("mongoose");

const usageSchema = new mongoose.Schema({
  method: { type: String, required: true },
  path: { type: String, required: true },
  hits: { type: Number, default: 0 },
  lastSeen: Date,
});
usageSchema.index({ method: 1, path: 1 }, { unique: true });

module.exports = mongoose.model("Usage", usageSchema);