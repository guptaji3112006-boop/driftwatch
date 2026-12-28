const router = require("express").Router();
const { learn } = require("schema-engine");
const Endpoint = require("../models/Endpoint");
const DriftEvent = require("../models/DriftEvent");
const requireAuth = require("../middleware/auth");

router.post("/ingest/events", async (req, res) => {
  const key = process.env.DRIFTWATCH_API_KEY;
  if (!key || req.get("x-api-key") !== key) {
    return res.status(401).json({ message: "Invalid API key" });
  }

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

  const endpoint = await Endpoint.findOne({ method, path });

  if (!endpoint) {
    await Endpoint.create({ method, path, schemaJson: JSON.stringify(schema) });
    return res.status(201).json({ result: "baseline saved" });
  }

  const history = learn(JSON.parse(endpoint.schemaJson), schema);
  const schemaJson = JSON.stringify(history.schema);

  if (schemaJson === endpoint.schemaJson) {
    return res.json({ result: "no change" });
  }

  if (history.changes.length) {
    await DriftEvent.create({ method, path, changes: history.changes });
  }
  endpoint.schemaJson = schemaJson;
  await endpoint.save();
  res.json({ result: "updated", changes: history.changes });
});

router.get("/drift-events", async (req, res) => {
  res.json(await DriftEvent.find().sort({ createdAt: -1 }).limit(50));
});

 
router.get("/drift-events", requireAuth, async (req, res) => {
  res.json(await DriftEvent.find().sort({ createdAt: -1 }).limit(50));
});

module.exports = router;
