require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const driftRoutes = require("./routes/drift");
const usageRoutes = require("./routes/usage");
const authRoutes = require("./routes/auth");
const projectRoutes = require("./routes/projects");
const authLimit = require("./middleware/authLimit");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing in server/.env");
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "200kb" }));

app.get("/", (req, res) => res.json({ message: "DriftWatch API running" }));
app.use("/api/auth", authLimit, authRoutes);
app.use("/api", driftRoutes);
app.use("/api", usageRoutes);
app.use("/api", projectRoutes);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on ${PORT}`));
});