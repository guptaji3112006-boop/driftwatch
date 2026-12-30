const router = require("express").Router();
const mongoose = require("mongoose");
const crypto = require("crypto");
const requireAuth = require("../middleware/auth");
const { hashKey } = require("../middleware/apiKey");
const Project = require("../models/Project");
const { KEY_FIELDS } = require("../environments");

const MAX_PROJECTS = 20;

const newApiKey = () => `dw_${crypto.randomBytes(24).toString("hex")}`;

router.get("/projects", requireAuth, async (req, res) => {
  const projects = await Project.find({ userId: req.userId }).select(
    "name createdAt",
  );
  res.json(projects);
});

router.post("/projects", requireAuth, async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name || name.length > 60) {
    return res.status(400).json({ message: "Name must be 1 to 60 characters" });
  }

  if (await Project.findOne({ userId: req.userId, name })) {
    return res
      .status(409)
      .json({ message: "You already have a project with this name" });
  }
  
  if ((await Project.countDocuments({ userId: req.userId })) >= MAX_PROJECTS) {
    return res.status(403).json({ message: `You can have up to ${MAX_PROJECTS} projects` });
  }

  const apiKey = newApiKey();
  const project = await Project.create({
    userId: req.userId,
    name,
    keyHash: hashKey(apiKey),
  });

  res.status(201).json({ _id: project._id, name, apiKey });
});

// Creates or replaces one environment's key. An old one stops working at once
router.post("/projects/:id/rotate-key", requireAuth, async (req, res) => {
  const { environment = "production" } = req.query;
  const fields = { ...KEY_FIELDS, release: "releaseKeyHash" };
  if (!Object.hasOwn(fields, environment)) {
    return res.status(400).json({ message: "Unknown environment" });
  }

  const apiKey = newApiKey();
  const project =
    mongoose.isValidObjectId(req.params.id) &&
    (await Project.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { [fields[environment]]: hashKey(apiKey) }
    ));

  if (!project) return res.status(404).json({ message: "Project not found" });
  res.json({ apiKey });
});

module.exports = router;
