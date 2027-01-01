const router = require("express").Router();
const Release = require("../models/Release");
const { requireReleaseKey } = require("../middleware/apiKey");
const { badKeyLimit } = require("../middleware/limits");
const { checkRelease, isName } = require("../services/releaseRules");
const { verifyDeployment } = require("../services/releaseAccept");
const { ENVIRONMENTS } = require("../environments");

// Uses a separate release key: the key inside your app cannot approve changes
router.post("/releases", badKeyLimit, requireReleaseKey, async (req, res) => {
  const problem = checkRelease(req.body);
  if (problem) return res.status(400).json({ message: problem });

  const { release: name, environment, changes } = req.body;
  try {
    await Release.create({
      projectId: req.projectId,
      environment,
      name,
      changes,
      requireDeploy: req.body.confirm === true,
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return res.status(409).json({ message: "This release is already registered. Use a new name" });
  }
  res.status(201).json({ release: name, environment, changes: changes.length });
});

// CI calls this after the deployment and its health checks have succeeded
router.post("/releases/deployed", badKeyLimit, requireReleaseKey, async (req, res) => {
  const { release, environment } = req.body || {};
  if (!isName(release) || !ENVIRONMENTS.includes(environment)) {
    return res.status(400).json({ message: "release and a valid environment are required" });
  }
  const outcome = await verifyDeployment(req.projectId, environment, release);
  if (!outcome) return res.status(404).json({ message: "This release is not registered" });
  res.json(outcome);
});

module.exports = router;
