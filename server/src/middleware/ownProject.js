const mongoose = require("mongoose");
const Project = require("../models/Project");
const { ENVIRONMENTS } = require("../environments");

// Lets a user read only the data of a project they own
async function requireOwnProject(req, res, next) {
  const { projectId, environment = "production" } = req.query;
  if (!ENVIRONMENTS.includes(environment)) {
    return res.status(400).json({ message: "Unknown environment" });
  }
  const project =
    mongoose.isValidObjectId(projectId) &&
    (await Project.findOne({ _id: projectId, userId: req.userId }));

  if (!project) return res.status(404).json({ message: "Project not found" });

  req.projectId = project._id;
  req.environment = environment;
  next();
}

module.exports = requireOwnProject;