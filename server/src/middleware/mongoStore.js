const crypto = require("crypto");
const RateLimit = require("../models/RateLimit");

// Keeps express-rate-limit counts in MongoDB, so a restart does not clear them
class MongoStore {
  constructor(name) {
    this.name = name;
    this.prefix = `${name}:`; // tells the library these counters are separate
  }

  init({ windowMs }) {
    this.windowMs = windowMs;
  }

  // Hashed, so IP addresses are not stored
  id(key) {
    return `${this.name}:${crypto.createHash("sha256").update(key).digest("hex")}`;
  }

  async increment(key) {
    const now = new Date();
    const active = { $gt: ["$expiresAt", now] };
    // One atomic update: count up, or start again if the window has ended
    const save = () =>
      RateLimit.findOneAndUpdate(
        { _id: this.id(key) },
        [
          {
            $set: {
              hits: { $cond: [active, { $add: ["$hits", 1] }, 1] },
              expiresAt: { $cond: [active, "$expiresAt", new Date(now.getTime() + this.windowMs)] },
            },
          },
        ],
        { upsert: true, returnDocument: "after", updatePipeline: true }
      );
    const record = await save().catch((error) => {
      if (error.code !== 11000) throw error;
      return save();
    });
    return { totalHits: record.hits, resetTime: record.expiresAt };
  }

  async decrement(key) {
    await RateLimit.updateOne({ _id: this.id(key), hits: { $gt: 0 } }, { $inc: { hits: -1 } });
  }

  async resetKey(key) {
    await RateLimit.deleteOne({ _id: this.id(key) });
  }
}

module.exports = MongoStore;
