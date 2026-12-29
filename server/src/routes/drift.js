const router = require("express").Router();
const { learn } = require("schema-engine");
const Endpoint = require("../models/Endpoint");
const DriftEvent = require("../models/DriftEvent");
const requireAuth = require("../middleware/auth");
const { requireApiKey } = require("../middleware/apiKey");
const requireOwnProject = require("../middleware/ownProject");

router.post("/ingest/events", requireApiKey, async (req, res) => {
  const { method, path, schema } = req.body || {};
  if (
    typeof method !== "string" ||
    typeof path !== "string" ||
    typeof schema?.type !== "string"
  ) {
    return res
      .status(400)
      .json({ message: "method, path and schema are required" });
  }

  const endpoint = await Endpoint.findOne({ projectId: req.projectId, method, path });

  if (!endpoint) {
    await Endpoint.create({ projectId: req.projectId, method, path, schemaJson: JSON.stringify(schema) });
    return res.status(201).json({ result: "baseline saved" });
  }

  const history = learn(JSON.parse(endpoint.schemaJson), schema);
  const schemaJson = JSON.stringify(history.schema);

  if (schemaJson === endpoint.schemaJson) {
    return res.json({ result: "no change" });
  }

  if (history.changes.length) {
    await DriftEvent.create({
      projectId: req.projectId,
      method,
      path,
      changes: history.changes,
    });
  }
  endpoint.schemaJson = schemaJson;
  await endpoint.save();
  res.json({ result: "updated", changes: history.changes });
});

router.get("/drift-events", requireAuth, requireOwnProject, async (req, res) => {
  res.json(await DriftEvent.find({ projectId: req.projectId }).sort({ createdAt: -1 }).limit(50));
});

module.exports = router;