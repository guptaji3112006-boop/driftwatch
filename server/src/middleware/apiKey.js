const crypto = require("crypto");
const Project = require("../models/Project");
const { ENVIRONMENTS, KEY_FIELDS } = require("../environments");

const hashKey = (key) => crypto.createHash("sha256").update(key).digest("hex");

// The key decides the environment, so a client cannot choose another one
async function requireApiKey(req, res, next) {
  const key = req.get("x-api-key");
  const hash = key && hashKey(key);
  const fields = Object.values(KEY_FIELDS);
  const project = hash && (await Project.findOne({ $or: fields.map((field) => ({ [field]: hash })) }));

  if (!project) return res.status(401).json({ message: "Invalid API key" });

  req.projectId = project._id;
  req.environment = ENVIRONMENTS.find((name) => project[KEY_FIELDS[name]] === hash);
  next();
}

module.exports = { requireApiKey, hashKey };
