const mongoose = require("mongoose");

// One counter per limiter and caller. MongoDB deletes it after the window ends
const rateLimitSchema = new mongoose.Schema({
  _id: String,
  hits: Number,
  expiresAt: { type: Date, expires: 0 },
});

module.exports = mongoose.model("RateLimit", rateLimitSchema);
