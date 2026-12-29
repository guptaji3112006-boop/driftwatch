const mongoose = require("mongoose");

const driftEventSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    method: String,
    path: String,
    changes: [mongoose.Schema.Types.Mixed],
  },
  { timestamps: true }
);

module.exports = mongoose.model("DriftEvent", driftEventSchema);