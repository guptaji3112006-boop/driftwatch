const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    resetHash: { type: String, index: { sparse: true } },
    resetExpires: Date,
    sessionVersion: { type: Number, default: 0 }, // raised to end every old login
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);