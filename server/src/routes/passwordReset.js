const router = require("express").Router();
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");
const MongoStore = require("../middleware/mongoStore");
const sendEmail = require("../services/sendEmail");

const hash = (token) => crypto.createHash("sha256").update(token).digest("hex");

// Counts every request, so nobody can flood an inbox
const forgotLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  store: new MongoStore("forgot"),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again in 15 minutes" },
});

router.post("/forgot-password", forgotLimit, async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const appUrl = process.env.APP_URL;
  if (!appUrl) throw new Error("APP_URL is missing");

  const token = crypto.randomBytes(32).toString("hex");
  const user =
    email &&
    (await User.findOneAndUpdate(
      { email },
      { resetHash: hash(token), resetExpires: new Date(Date.now() + 30 * 60 * 1000) }
    ));

  if (user) {
    // Not awaited, so the reply takes about as long for unknown emails
    sendEmail({
      to: user.email,
      subject: "Reset your DriftWatch password",
      text: `Open this link to choose a new password. It works once, for 30 minutes.\n\n${appUrl}/#reset=${token}\n\nIf you did not ask for this, ignore this email.`,
    }).catch((error) => console.error("Reset email failed:", error.message));
  }

  // The same answer either way, so nobody can find out who has an account
  res.json({ message: "If that email is registered, a reset link has been sent" });
});

router.post("/reset-password", async (req, res) => {
  const { token, password } = req.body || {};
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: "Password must be 8 to 72 characters" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  // Finding and clearing in one step makes the link work only once
  const user =
    typeof token === "string" &&
    (await User.findOneAndUpdate(
      { resetHash: hash(token), resetExpires: { $gt: new Date() } },
      { $set: { passwordHash }, $unset: { resetHash: 1, resetExpires: 1 }, $inc: { sessionVersion: 1 } }
    ));

  if (!user) return res.status(400).json({ message: "This link is invalid or has expired" });
  res.json({ message: "Password changed. You can log in now" });
});

module.exports = router;
