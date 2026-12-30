const router = require("express").Router();
const Release = require("../models/Release");
const { requireReleaseKey } = require("../middleware/apiKey");
const { badKeyLimit } = require("../middleware/limits");
const { checkRelease } = require("../services/releaseRules");

// Uses a separate release key: the key inside your app cannot approve changes
router.post("/releases", badKeyLimit, requireReleaseKey, async (req, res) => {
  const problem = checkRelease(req.body);
  if (problem) return res.status(400).json({ message: problem });

  const { release: name, environment, changes } = req.body;
  try {
    await Release.create({ projectId: req.projectId, environment, name, changes });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return res.status(409).json({ message: "This release is already registered. Use a new name" });
  }
  res.status(201).json({ release: name, environment, changes: changes.length });
});

module.exports = router;
