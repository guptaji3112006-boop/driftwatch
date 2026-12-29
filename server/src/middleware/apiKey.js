const crypto = require("crypto");
const Project = require("../models/Project");

const hashKey = (key) => crypto.createHash("sha256").update(key).digest("hex");

async function requireApiKey(req, res, next) {
  const key = req.get("x-api-key");
  const project = key && (await Project.findOne({ keyHash: hashKey(key) }));

  if (!project) return res.status(401).json({ message: "Invalid API key" });

  req.projectId = project._id;
  next();
}

module.exports = { requireApiKey, hashKey };
