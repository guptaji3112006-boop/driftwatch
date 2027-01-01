require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const app = require("./app");
const migrate = require("./services/migrate");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing in server/.env");
  process.exit(1);
}

// Log the reason before stopping. Render then starts a fresh copy
for (const name of ["uncaughtException", "unhandledRejection"]) {
  process.on(name, (error) => {
    console.error(`${name}:`, error);
    process.exit(1);
  });
}

const PORT = process.env.PORT || 5000;

connectDB()
  .then(migrate)
  .then(() => {
    const server = app.listen(PORT, () => console.log(`Server running on ${PORT}`));

    // Render sends SIGTERM on every deploy: finish open requests, then exit
    process.once("SIGTERM", () => {
      console.log("Shutting down");
      setTimeout(() => process.exit(1), 10000).unref();
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      });
    });
  })
  .catch((error) => {
    console.error("Startup failed:", error.message);
    process.exit(1);
  });