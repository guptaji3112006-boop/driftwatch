const router = require("express").Router();
const Usage = require("../models/Usage");
const requireAuth = require("../middleware/auth");
const { requireApiKey } = require("../middleware/apiKey");
const { badKeyLimit, projectLimit } = require("../middleware/limits");
const ignoreRepeats = require("../middleware/ignoreRepeats");
const requireOwnProject = require("../middleware/ownProject");

router.post("/ingest/hits", badKeyLimit, requireApiKey, projectLimit, ignoreRepeats, async (req, res) => {
  const { method, path } = req.body || {};
  if (typeof method !== "string" || typeof path !== "string") {
    return res.status(400).json({ message: "method and path are required" });
  }

  const save = () =>
    Usage.updateOne(
      { projectId: req.projectId, environment: req.environment, method, path },
      { $inc: { hits: 1 }, $set: { lastSeen: new Date() } },
      { upsert: true }
    );

  // Two first calls can collide; the retry finds the record and updates it
  await save().catch((error) => {
    if (error.code !== 11000) throw error;
    return save();
  });
  res.status(204).end();
});

router.get("/endpoints", requireAuth, requireOwnProject, async (req, res) => {
  const limit = (Number(process.env.UNUSED_AFTER_MINUTES) || 43200) * 60000;
  const rows = await Usage.find({ projectId: req.projectId, environment: req.environment }).sort({ lastSeen: 1 }).limit(1000).lean(); // oldest first

  res.json(
    rows.map((row) => ({
      ...row,
      unused: Date.now() - new Date(row.lastSeen) > limit,
    })),
  );
});

 

module.exports = router;