require("dotenv").config();
const connectDB = require("./config/db");
const app = require("./app");
const migrate = require("./services/migrate");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing in server/.env");
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

connectDB()
  .then(migrate)
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on ${PORT}`));
  })
  .catch((error) => {
    console.error("Startup failed:", error.message);
    process.exit(1);
  });