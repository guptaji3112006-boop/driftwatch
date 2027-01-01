const { rateLimit } = require("express-rate-limit");
const MongoStore = require("./mongoStore");

const settings = { standardHeaders: "draft-8", legacyHeaders: false };

// Every signup attempt counts: 5 per hour for each IP address
const registerLimit = rateLimit({
  ...settings,
  windowMs: 60 * 60 * 1000,
  store: new MongoStore("register"),
  limit: Number(process.env.REGISTER_LIMIT) || 5,
  message: { message: "Too many new accounts. Try again later" },
});

// Slows down guessing of API keys: only rejected keys count
const badKeyLimit = rateLimit({
  ...settings,
  windowMs: 60 * 1000,
  limit: 30,
  store: new MongoStore("bad-key"),
  skipSuccessfulRequests: true,
  requestWasSuccessful: (req, res) => res.statusCode !== 401,
  message: { message: "Too many invalid API keys" },
});

// Each environment of a project gets its own allowance. Use after requireApiKey
const projectLimit = rateLimit({
  ...settings,
  windowMs: 60 * 1000,
  limit: Number(process.env.INGEST_LIMIT) || 600,
  keyGenerator: (req) => `${req.projectId}:${req.environment}`,
  message: { message: "Project event limit reached" },
});

module.exports = { registerLimit, badKeyLimit, projectLimit };
