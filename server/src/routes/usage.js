const router = require("express").Router();
const Usage = require("../models/Usage");
const requireAuth = require("../middleware/auth");

router.post("/ingest/hits", async (req, res) => {
  const key = process.env.DRIFTWATCH_API_KEY;
  if (!key || req.get("x-api-key") !== key) {
    return res.status(401).json({ message: "Invalid API key" });
  }

  const { method, path } = req.body || {};
  if (typeof method !== "string" || typeof path !== "string") {
    return res.status(400).json({ message: "method and path are required" });
  }

  await Usage.updateOne(
    { method, path },
    { $inc: { hits: 1 }, $set: { lastSeen: new Date() } },
    { upsert: true },
  );
  res.status(204).end();
});

router.get("/endpoints", requireAuth, async (req, res) => {
  const limit = (Number(process.env.UNUSED_AFTER_MINUTES) || 43200) * 60000;
  const rows = await Usage.find().sort({ lastSeen: 1 }).lean();

  res.json(
    rows.map((row) => ({
      ...row,
      unused: Date.now() - new Date(row.lastSeen) > limit,
    })),
  );
});

router.get("/endpoints", async (req, res) => {
  // 43200 minutes = 30 days
  const limit = (Number(process.env.UNUSED_AFTER_MINUTES) || 43200) * 60000;
  const rows = await Usage.find().sort({ lastSeen: 1 }).lean();

  res.json(
    rows.map((row) => ({
      ...row,
      unused: Date.now() - new Date(row.lastSeen) > limit,
    })),
  );
});

module.exports = router;
