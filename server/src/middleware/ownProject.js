const mongoose = require("mongoose");
const Project = require("../models/Project");

// Lets a user read only the data of a project they own
async function requireOwnProject(req, res, next) {
  const { projectId } = req.query;
  const project =
    mongoose.isValidObjectId(projectId) &&
    (await Project.findOne({ _id: projectId, userId: req.userId }));

  if (!project) return res.status(404).json({ message: "Project not found" });

  req.projectId = project._id;
  next();
}

module.exports = requireOwnProject;