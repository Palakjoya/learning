import jwt from "jsonwebtoken";

const LogSignMiddleware = (requiredRole) => {
  return (req, res, next) => {
    const token = req.headers.token;

    if (!token) {
      return res.status(401).json({ message: "Token nahi mila" });
    }

    try {
      // Check this line in your middleware
const decoded = jwt.verify(token, process.env.secret_key || "your_fallback_secret");
      // const decoded = jwt.verify(token, process.env.secret_key);

      req.role = decoded.role;

      if (requiredRole && decoded.role !== requiredRole) {
        return res.status(403).json({ message: "Access denied" });
      }

      next();
    } catch (err) {
      console.log("JWT ERROR:", err.message);
      return res.status(401).json({ message: "Token invalid hai" });
    }
  };
};

export default LogSignMiddleware;
