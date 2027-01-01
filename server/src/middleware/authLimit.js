const { rateLimit } = require("express-rate-limit");
const MongoStore = require("./mongoStore");

// 10 failed or rejected attempts per IP address in 15 minutes
module.exports = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  store: new MongoStore("auth"),
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again in 15 minutes" },
});