const mongoose = require("mongoose");

// Remembers event IDs for a day, so SDK retries are not counted twice
const receivedEventSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, required: true },
  eventId: { type: String, required: true },
  done: Boolean,
  claimedAt: Date,
  createdAt: { type: Date, default: Date.now, expires: 24 * 60 * 60 },
});
receivedEventSchema.index({ projectId: 1, eventId: 1 }, { unique: true });

module.exports = mongoose.model("ReceivedEvent", receivedEventSchema);
