require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const driftRoutes = require("./routes/drift");
const usageRoutes = require("./routes/usage");

const app = express();
app.use(cors());
app.use(express.json({ limit: "200kb" }));

app.get("/", (req, res) => res.json({ message: "DriftWatch API running" }));
app.use("/api", driftRoutes);
app.use("/api", usageRoutes);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on ${PORT}`));
});