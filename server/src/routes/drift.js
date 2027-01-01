const router = require("express").Router();
const mongoose = require("mongoose");
const DriftEvent = require("../models/DriftEvent");
const recordSchema = require("../services/recordSchema");
const { isName } = require("../services/releaseRules");
const { acceptAlert, rejectAlert } = require("../services/reviewAlert");
const Endpoint = require("../models/Endpoint");
const SchemaVersion = require("../models/SchemaVersion");
const isValidSchema = require("../services/validateSchema");
const requireAuth = require("../middleware/auth");
const { requireApiKey } = require("../middleware/apiKey");
const { badKeyLimit, projectLimit } = require("../middleware/limits");
const ignoreRepeats = require("../middleware/ignoreRepeats");
const requireOwnProject = require("../middleware/ownProject");

router.post("/ingest/events", badKeyLimit, requireApiKey, projectLimit, ignoreRepeats, async (req, res) => {
  const { method, path, schema, release } = req.body || {};
  if (
    typeof method !== "string" ||
    typeof path !== "string" ||
    !isValidSchema(schema)
  ) {
    return res
      .status(400)
      .json({ message: "method, path and a valid schema are required" });
  }

  const outcome = await recordSchema({
    projectId: req.projectId,
    environment: req.environment,
    method,
    path,
    schema,
    release: isName(release) ? release : undefined,
  });
  res.status(outcome.result === "baseline saved" ? 201 : 200).json(outcome);
});

const owner = [requireAuth, requireOwnProject];

router.get("/drift-events", owner, async (req, res) => {
  // Alerts saved before versioning have no fingerprint and are left out
  const filter = {
    projectId: req.projectId,
    environment: req.environment,
    fingerprint: { $exists: true },
  };
  res.json(await DriftEvent.find(filter).select("-observedSchemaJson").sort({ lastSeenAt: -1 }).limit(50));
});

// Totals over every open alert in this project and environment, not only the 50 in the list
router.get("/drift-stats", owner, async (req, res) => {
  const [row] = await DriftEvent.aggregate([
    {
      $match: {
        projectId: req.projectId,
        environment: req.environment,
        fingerprint: { $exists: true },
        status: "open",
      },
    },
    {
      $group: {
        _id: null,
        openAlerts: { $sum: 1 },
        openBreakingChanges: {
          $sum: {
            $size: {
              $filter: {
                input: { $ifNull: ["$changes", []] },
                as: "c",
                cond: { $eq: ["$$c.severity", "breaking"] },
              },
            },
          },
        },
        endpoints: { $addToSet: { $concat: ["$method", " ", "$path"] } },
      },
    },
  ]);

  res.json({
    openAlerts: row?.openAlerts || 0,
    openBreakingChanges: row?.openBreakingChanges || 0,
    endpointsWithAlerts: row?.endpoints.length || 0,
  });
});

router.post("/drift-events/:id/:action", owner, async (req, res) => {
  const { id, action } = req.params;
  const review = { accept: acceptAlert, reject: rejectAlert }[action];
  if (!review || !mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Not found" });
  }

  const outcome = await review(id, req.projectId);
  if (!outcome) return res.status(409).json({ message: "This alert is no longer open" });
  if (outcome.conflict) {
    return res.status(409).json({ message: "The approved version just changed. Check the newest alerts" });
  }
  res.json({ version: outcome.version });
});

// Both schemas for one alert, for the side-by-side comparison
router.get("/drift-events/:id/detail", owner, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: "Not found" });
  }

  const alert = await DriftEvent.findOne({
    _id: req.params.id,
    projectId: req.projectId,
    environment: req.environment,
    fingerprint: { $exists: true },
  });
  if (!alert) return res.status(404).json({ message: "Not found" });

  const approved = alert.baseVersionId && (await SchemaVersion.findById(alert.baseVersionId));
  res.json({
    status: alert.status,
    changes: alert.changes,
    approvedSchema: approved ? JSON.parse(approved.schemaJson) : null,
    observedSchema: alert.observedSchemaJson ? JSON.parse(alert.observedSchemaJson) : null,
  });
});

router.get("/versions", owner, async (req, res) => {
  const { method, path } = req.query;
  if (typeof method !== "string" || typeof path !== "string") {
    return res.status(400).json({ message: "method and path are required" });
  }

  const endpoint = await Endpoint.findOne({
    projectId: req.projectId,
    environment: req.environment,
    method,
    path,
  });
  const versions = endpoint
    ? await SchemaVersion.find({ endpointId: endpoint._id }).sort({ version: -1 }).limit(20)
    : [];

  res.json(
    versions.map((v) => ({
      version: v.version,
      source: v.source,
      release: v.release,
      createdAt: v.createdAt,
      schema: JSON.parse(v.schemaJson),
    }))
  );
});

module.exports = router;
