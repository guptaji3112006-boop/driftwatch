const mongoose = require("mongoose");

const driftEventSchema = new mongoose.Schema(
  {
    method: String,
    path: String,
    changes: [mongoose.Schema.Types.Mixed],
  },
  { timestamps: true }
);

module.exports = mongoose.model("DriftEvent", driftEventSchema);