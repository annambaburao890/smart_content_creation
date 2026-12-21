const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    return res.status(500).json({ message: "Authentication is not configured" });
  }

  const authorization = req.headers.authorization || "";
  const [scheme, token] = authorization.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const payload = jwt.verify(token, secret, {
      issuer: "smart-content-creation",
    });
    if (typeof payload.sub !== "string") {
      return res.status(401).json({ message: "Invalid authentication token" });
    }

    req.userId = payload.sub;
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Invalid or expired authentication token" });
    }
    return next(error);
  }
};
