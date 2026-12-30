const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    keyHash: { type: String, required: true, unique: true }, // Production
    developmentKeyHash: { type: String, unique: true, sparse: true },
    stagingKeyHash: { type: String, unique: true, sparse: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Project", projectSchema);
