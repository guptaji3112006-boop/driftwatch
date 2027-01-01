const mongoose = require("mongoose");

// Changes a team says it intends to make in one release. Never edited once saved
const releaseSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    environment: { type: String, required: true },
    name: { type: String, required: true },
    changes: [mongoose.Schema.Types.Mixed],
    requireDeploy: Boolean, // also wait for the deploy signal
    deployedAt: Date,
  },
  { timestamps: true }
);
releaseSchema.index({ projectId: 1, environment: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("Release", releaseSchema);
