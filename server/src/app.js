const path = require("path");
const express = require("express");

const helmet = require("helmet");
const mongoose = require("mongoose");
const driftRoutes = require("./routes/drift");
const usageRoutes = require("./routes/usage");
const authRoutes = require("./routes/auth");
const passwordResetRoutes = require("./routes/passwordReset");
const projectRoutes = require("./routes/projects");
const releaseRoutes = require("./routes/releases");
const authLimit = require("./middleware/authLimit");
const requestLog = require("./middleware/requestLog");

const app = express();
app.set("trust proxy", 1); // needed for the login limit on Render
// The dashboard is served from this same address, so no other website needs access
app.use(helmet());
app.use(requestLog);
app.use(express.json({ limit: "200kb" }));

// For Render and uptime monitors: healthy only while the database is connected
app.get("/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ status: connected ? "ok" : "database unavailable" });
});

app.use(express.static(path.join(__dirname, "../../client/dist")));
app.use("/api/auth", authLimit, authRoutes);
app.use("/api/auth", passwordResetRoutes);
app.use("/api", driftRoutes);
app.use("/api", usageRoutes);
app.use("/api", projectRoutes);
app.use("/api", releaseRoutes);
// Lets a refresh on a dashboard page such as /changes load the app
app.get(/^\/(?!api\/).*/, (req, res, next) => {
  res.sendFile(path.join(__dirname, "../../client/dist/index.html"), (error) => error && next());
});

app.use("/api", (req, res) => res.status(404).json({ message: "Not found" }));

// Never send stack traces or file paths to the client
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  // Details stay in the server log
  if (status === 500) console.error(`${req.method} ${req.path} failed (request ${req.id}):`, error);

  const messages = { 400: "Invalid request", 413: "Request is too large", 500: "Something went wrong" };
  res.status(status).json({ message: messages[status] || "Request failed" });
});

module.exports = app;