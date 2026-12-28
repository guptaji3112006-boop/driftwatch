const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const token = (req.get("authorization") || "").replace("Bearer ", "");

  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).userId;
    next();
  } catch {
    res.status(401).json({ message: "Please log in" });
  }
}

module.exports = requireAuth;