const router = require("express").Router();
const crypto = require("crypto");
const requireAuth = require("../middleware/auth");
const { hashKey } = require("../middleware/apiKey");
const Project = require("../models/Project");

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
  
  const apiKey = `dw_${crypto.randomBytes(24).toString("hex")}`;
  const project = await Project.create({
    userId: req.userId,
    name,
    keyHash: hashKey(apiKey),
  });

  res.status(201).json({ _id: project._id, name, apiKey });
});

module.exports = router;
