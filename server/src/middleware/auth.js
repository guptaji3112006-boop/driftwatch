const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function requireAuth(req, res, next) {
  const token = (req.get("authorization") || "").replace("Bearer ", "");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Please log in" });
  }

  // A password reset raises the version, which ends older logins
  const user = await User.findById(payload.userId).select("sessionVersion");
  if (!user || (payload.version || 0) !== (user.sessionVersion || 0)) {
    return res.status(401).json({ message: "Please log in" });
  }

  req.userId = payload.userId;
  next();
}

module.exports = requireAuth;
