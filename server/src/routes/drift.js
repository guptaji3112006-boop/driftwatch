const router = require("express").Router();
const DriftEvent = require("../models/DriftEvent");
const recordSchema = require("../services/recordSchema");
const isValidSchema = require("../services/validateSchema");
const requireAuth = require("../middleware/auth");
const { requireApiKey } = require("../middleware/apiKey");
const { badKeyLimit, projectLimit } = require("../middleware/limits");
const requireOwnProject = require("../middleware/ownProject");

router.post("/ingest/events", badKeyLimit, requireApiKey, projectLimit, async (req, res) => {
  const { method, path, schema } = req.body || {};
  if (
    typeof method !== "string" ||
    typeof path !== "string" ||
    !isValidSchema(schema)
  ) {
    return res
      .status(400)
      .json({ message: "method, path and a valid schema are required" });
  }

  const outcome = await recordSchema({ projectId: req.projectId, method, path, schema });
  res.status(outcome.result === "baseline saved" ? 201 : 200).json(outcome);
});

router.get("/drift-events", requireAuth, requireOwnProject, async (req, res) => {
  res.json(await DriftEvent.find({ projectId: req.projectId }).sort({ createdAt: -1 }).limit(50));
});

module.exports = router;