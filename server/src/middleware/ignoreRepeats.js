const ReceivedEvent = require("../models/ReceivedEvent");

// Use after requireApiKey. Events from older SDKs have no ID and pass through
async function ignoreRepeats(req, res, next) {
  const eventId = req.body?.eventId;
  if (typeof eventId !== "string" || eventId.length > 64) return next();

  const id = { projectId: req.projectId, eventId };
  try {
    await ReceivedEvent.create(id);
  } catch (error) {
    if (error.code !== 11000) throw error;
    return res.json({ result: "duplicate" });
  }

  // If handling fails, forget the ID so that the retry is processed
  res.on("finish", () => {
    if (res.statusCode >= 400) ReceivedEvent.deleteOne(id).catch(() => {});
  });
  next();
}

module.exports = ignoreRepeats;
