const mongoose = require("mongoose");

// Points to the version that responses are compared with
const endpointBaselineSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    endpointId: { type: mongoose.Schema.Types.ObjectId, ref: "Endpoint", required: true, unique: true },
    activeSchemaVersionId: { type: mongoose.Schema.Types.ObjectId, ref: "SchemaVersion", required: true },
    previousSchemaVersionId: { type: mongoose.Schema.Types.ObjectId, ref: "SchemaVersion" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EndpointBaseline", endpointBaselineSchema);
