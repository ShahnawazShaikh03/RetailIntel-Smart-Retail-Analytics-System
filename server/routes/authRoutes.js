import { Router } from "express";
import rateLimit from "express-rate-limit";
import { currentUser, login, logout, register } from "../controllers/authController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many authentication attempts; try again later" }
});

router.post("/register", loginLimiter, register);
router.post("/login", loginLimiter, login);
router.post("/logout", logout);
router.get("/me", requireAuth, currentUser);

export default router;
