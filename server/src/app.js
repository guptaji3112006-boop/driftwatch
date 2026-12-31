const path = require("path");
const express = require("express");

const helmet = require("helmet");
const driftRoutes = require("./routes/drift");
const usageRoutes = require("./routes/usage");
const authRoutes = require("./routes/auth");
const projectRoutes = require("./routes/projects");
const releaseRoutes = require("./routes/releases");
const authLimit = require("./middleware/authLimit");

const app = express();
app.set("trust proxy", 1); // needed for the login limit on Render
// The dashboard is served from this same address, so no other website needs access
app.use(helmet());
app.use(express.json({ limit: "200kb" }));

app.use(express.static(path.join(__dirname, "../../client/dist")));
app.use("/api/auth", authLimit, authRoutes);
app.use("/api", driftRoutes);
app.use("/api", usageRoutes);
app.use("/api", projectRoutes);
app.use("/api", releaseRoutes);
// Lets a refresh on a dashboard page such as /changes load the app
app.get(/^\/(?!api\/).*/, (req, res, next) => {
  res.sendFile(path.join(__dirname, "../../client/dist/index.html"), (error) => error && next());
});

module.exports = app;