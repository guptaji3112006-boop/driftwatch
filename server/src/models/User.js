const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    resetHash: String,
    resetExpires: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);