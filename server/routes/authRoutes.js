import express from "express";
import {
  registerUser,
  verifyEmail,
  resendVerificationEmail,
  loginUser,
  googleLogin,
  getMe,
  logoutUser,
  getStudentProfile,
  updateStudentProfile,
  changeStudentPassword,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";

import { registerSchema, loginSchema } from "../utils/validation.js";
import { validate } from "../middleware/validateMiddleware.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import rateLimit from "express-rate-limit";

const router = express.Router();

// Limit resend verification requests
const resendVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many verification requests. Please try again after 15 minutes.",
  },
});
// Limit repeated login requests
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
});
// Limit password reset requests to protect email delivery
const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many password reset requests. Please try again after 15 minutes.",
  },
});

// Student registration
router.post("/register", validate(registerSchema), registerUser);

// Verify student email address
router.get("/verify-email/:token", verifyEmail);

// Resend student email verification link
router.post(
  "/resend-verification",
  resendVerificationLimiter,
  resendVerificationEmail,
);

// Student login
router.post("/login", loginLimiter, validate(loginSchema), loginUser);
// Google student login
router.post("/google", loginLimiter, googleLogin);

// Request password reset
router.post("/forgot-password", forgotPasswordLimiter, forgotPassword);

// Limit password reset attempts to prevent abuse
const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many password reset attempts. Please try again after 15 minutes.",
  },
});

// Reset password using email token
router.post("/reset-password/:token", resetPasswordLimiter, resetPassword);

// Get current logged-in student
router.get("/me", protect, getMe);

// Admin-only test route
router.get("/admin-test", protect, authorizeRoles("admin"), (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome, Admin!",
    user: req.user.fullName,
    role: req.user.role,
  });
});

// Student logout
router.post("/logout", logoutUser);

// Get student profile
router.get("/profile", protect, getStudentProfile);

// Update student profile
router.put("/profile", protect, updateStudentProfile);

// Change student password
router.put("/change-password", protect, changeStudentPassword);

export default router;
