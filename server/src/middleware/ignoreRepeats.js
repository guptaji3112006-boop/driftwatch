const ReceivedEvent = require("../models/ReceivedEvent");

// After this long, an unfinished event is treated as lost in a crash
const LEASE_MS = 30 * 1000;

// Use after requireApiKey. Events from older SDKs have no ID and pass through
async function ignoreRepeats(req, res, next) {
  const eventId = req.body?.eventId;
  if (typeof eventId !== "string" || eventId.length > 64) return next();

  const id = { projectId: req.projectId, eventId };
  try {
    await ReceivedEvent.create({ ...id, done: false, claimedAt: new Date() });
  } catch (error) {
    if (error.code !== 11000) throw error;

    // Take over an event whose earlier handling never finished
    const stale = await ReceivedEvent.findOneAndUpdate(
      { ...id, done: false, claimedAt: { $lt: new Date(Date.now() - LEASE_MS) } },
      { claimedAt: new Date() }
    );
    if (!stale) {
      // The SDK retries a 503. Records saved before this change count as done
      if (await ReceivedEvent.exists({ ...id, done: false })) {
        return res.status(503).json({ message: "Event is still being processed" });
      }
      return res.json({ result: "duplicate" });
    }
  }

  // Save the outcome before replying. A failed event is forgotten, so a retry runs it
  const end = res.end.bind(res);
  res.end = (...args) => {
    const save =
      res.statusCode < 400 ? ReceivedEvent.updateOne(id, { done: true }) : ReceivedEvent.deleteOne(id);
    save
      .catch((error) => console.error("Could not save event state:", error.message))
      .finally(() => end(...args));
    return res;
  };
  next();
}

module.exports = ignoreRepeats;
