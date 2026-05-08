// import express from "express";
// import { register, login, updateProfile } from "../controllers/LogSignController.js";
// import upload from "../middleware/multerMiddleware.js";
// import jwt from "jsonwebtoken";

// const router = express.Router();

// // Middleware
// const verifyToken = (req, res, next) => {
//   const authHeader = req.headers["authorization"];
//   const token = authHeader && authHeader.split(" ")[1];

//   if (!token) return res.status(401).json({ message: "Access Denied" });

//   try {
//     const verified = jwt.verify(token, process.env.secret_key);
//     req.user = verified;
//     next();
//   } catch (err) {
//     res.status(403).json({ message: "Invalid Token" });
//   }
// };

// // Routes
// router.post("/signup", register);
// router.post("/login", login);

// // ✨ Profile Update Route (Middleware + Controller)
// router.post("/update-profile", verifyToken, upload.single("profilePic"), updateProfile);

// router.get("/dashboard", verifyToken, (req, res) => {
//   res.json({
//     message: "Welcome to the Dashboard!",
//     userId: req.user.id
//   });
// });

// export default router;











import express from "express";
import passport from "passport"; // Social login ke liye zaroori hai
import { register, login, updateProfile, socialLoginSuccess } from "../controllers/LogSignController.js";
import upload from "../middleware/multerMiddleware.js";
import jwt from "jsonwebtoken";

const router = express.Router();

// --- Middleware: Token Verification ---
const verifyToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) return res.status(401).json({ message: "Access Denied" });

  try {
    const verified = jwt.verify(token, process.env.secret_key);
    req.user = verified;
    next();
  } catch (err) {
    res.status(403).json({ message: "Invalid Token" });
  }
};

// --- Standard Manual Routes ---
router.post("/signup", register);
router.post("/login", login);
router.post("/update-profile", verifyToken, upload.single("profilePic"), updateProfile);

router.get("/dashboard", verifyToken, (req, res) => {
  res.json({
    message: "Welcome to the Dashboard!",
    userId: req.user.id
  });
});

// --- ✨ Social Auth Routes (NextAuth Replacement) ---

// 1. Google Auth Routes
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));

router.get("/google/callback", 
  passport.authenticate("google", { session: false, failureRedirect: "http://localhost:5173/login" }),
  socialLoginSuccess // Ye controller function hum niche define karenge
);

// 2. GitHub Auth Routes
router.get("/github", passport.authenticate("github", { scope: ["user:email"] }));

router.get("/github/callback", 
  passport.authenticate("github", { session: false, failureRedirect: "http://localhost:5173/login" }),
  socialLoginSuccess
);

export default router;