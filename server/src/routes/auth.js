const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { registerLimit } = require("../middleware/limits");

function readInput(body) {
  const { email, password } = body || {};
  if (typeof email !== "string" || typeof password !== "string") return null;
  return { email: email.trim().toLowerCase(), password };
}

const tokenFor = (user) =>
  jwt.sign({ userId: String(user._id), version: user.sessionVersion || 0 }, process.env.JWT_SECRET, { expiresIn: "1d" });

router.post("/register", registerLimit, async (req, res) => {
  const input = readInput(req.body);
  if (!input || !/^\S+@\S+\.\S+$/.test(input.email)) {
    return res.status(400).json({ message: "Enter a valid email" });
  }
  // bcrypt only reads the first 72 bytes
  if (input.password.length < 8 || Buffer.byteLength(input.password) > 72) {
    return res.status(400).json({ message: "Password must be 8 to 72 characters" });
  }

  try {
    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await User.create({ email: input.email, passwordHash });
    res.status(201).json({ token: tokenFor(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }
    throw error;
  }
});

router.post("/login", async (req, res) => {
  const input = readInput(req.body);
  const user = input && (await User.findOne({ email: input.email }));

  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    return res.status(401).json({ message: "Wrong email or password" });
  }
  res.json({ token: tokenFor(user) });
});

module.exports = router;