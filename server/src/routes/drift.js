const router = require("express").Router();
const { compareSchemas, classifyChanges, fingerprintSchema } = require("schema-engine");
const Endpoint = require("../models/Endpoint");
const DriftEvent = require("../models/DriftEvent");

router.post("/ingest/events", async (req, res) => {
  const key = process.env.DRIFTWATCH_API_KEY;
  if (!key || req.get("x-api-key") !== key) {
    return res.status(401).json({ message: "Invalid API key" });
  }

  const { method, path, schema } = req.body || {};
  if (typeof method !== "string" || typeof path !== "string" || typeof schema?.type !== "string") {
    return res.status(400).json({ message: "method, path and schema are required" });
  }

  const fingerprint = fingerprintSchema(schema);
  console.log("Received:", method, path, fingerprint.slice(0, 8));
  const data = { fingerprint, schemaJson: JSON.stringify(schema) };
  const endpoint = await Endpoint.findOne({ method, path });

  if (!endpoint) {
    await Endpoint.create({ method, path, ...data });
    return res.status(201).json({ result: "baseline saved" });
  }

  if (endpoint.fingerprint === fingerprint) {
    return res.json({ result: "no change" });
  }

  const changes = classifyChanges(compareSchemas(JSON.parse(endpoint.schemaJson), schema));
  if (changes.length) await DriftEvent.create({ method, path, changes });
  Object.assign(endpoint, data);
  await endpoint.save();
  res.json({ result: "updated", changes });
});

router.get("/drift-events", async (req, res) => {
  res.json(await DriftEvent.find().sort({ createdAt: -1 }).limit(50));
});

module.exports = router;