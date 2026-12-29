const path = require("path");
const express = require("express");

const cors = require("cors");
const driftRoutes = require("./routes/drift");
const usageRoutes = require("./routes/usage");
const authRoutes = require("./routes/auth");
const projectRoutes = require("./routes/projects");
const authLimit = require("./middleware/authLimit");

const app = express();
app.set("trust proxy", 1); // needed for the login limit on Render
app.use(cors());
app.use(express.json({ limit: "200kb" }));

app.use(express.static(path.join(__dirname, "../../client/dist")));
app.use("/api/auth", authLimit, authRoutes);
app.use("/api", driftRoutes);
app.use("/api", usageRoutes);
app.use("/api", projectRoutes);

module.exports = app;