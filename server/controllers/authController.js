import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { generateToken } from "../utils/generateToken.js";
import crypto from "crypto";
import PasswordResetToken from "../models/PasswordResetToken.js";
import EmailVerificationToken from "../models/EmailVerificationToken.js";
import sendEmail from "../utils/sendEmail.js";
import { OAuth2Client } from "google-auth-library";

// Google OAuth client
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Set authentication cookie
const setTokenCookie = (res, token) => {
  const isProduction = process.env.NODE_ENV === "production";

  res.cookie("token", token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

// Student registration
export const registerUser = async (req, res, next) => {
  let createdUser = null;

  try {
    // Get validated registration information
    const { fullName, email, password } = req.body;

    // Normalize email address
    const normalizedEmail = email.trim().toLowerCase();

    // Check whether email already exists
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered.",
      });
    }

    // Hash the password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create the new student as unverified
    const user = await User.create({
      fullName,
      email: normalizedEmail,
      passwordHash,
      emailVerified: false,
    });

    createdUser = user;

    // Generate a secure verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");

    // Hash the token before storing it
    const tokenHash = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    // Store the hashed token with a 24-hour expiry
    await EmailVerificationToken.create({
      user: user._id,
      tokenHash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    // Create the verification link
    const clientUrl = (
      process.env.CLIENT_URL || "http://localhost:5173"
    ).replace(/\/$/, "");

    const verificationUrl = `${clientUrl}/verify-email/${verificationToken}`;

    // Send verification email
    await sendEmail({
      to: normalizedEmail,
      subject: "Verify your CS ExitPrep Email",
      text: `Welcome to CS ExitPrep!

Please verify your email address using this link:

${verificationUrl}

This link expires in 24 hours.

If you did not create this account, you can ignore this email.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px;">
          <h2>Welcome to CS ExitPrep!</h2>

          <p>Thank you for registering.</p>

          <p>Please click the button below to verify your email address.</p>

          <a
            href="${verificationUrl}"
            style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;"
          >
            Verify Email Address
          </a>

          <p>This verification link expires in 24 hours.</p>

          <p>If you did not create this account, you can ignore this email.</p>
        </div>
      `,
    });

    // Registration successful, but do not log the student in yet
    return res.status(201).json({
      success: true,
      message:
        "Registration successful! Please check your email to verify your account.",
    });
  } catch (error) {
    // Clean up an incomplete registration if email delivery fails
    if (createdUser) {
      await EmailVerificationToken.deleteMany({
        user: createdUser._id,
      });

      await User.deleteOne({
        _id: createdUser._id,
      });
    }

    // Handle duplicate email
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    next(error);
  }
};

// Verify student email address
export const verifyEmail = async (req, res, next) => {
  try {
    // Get the original token from the verification link
    const { token } = req.params;

    // Hash the received token
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    // Find a valid, unexpired verification token
    const verificationRecord = await EmailVerificationToken.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    });

    if (!verificationRecord) {
      return res.status(400).json({
        success: false,
        message: "This verification link is invalid or expired.",
      });
    }

    // Find the student account
    const user = await User.findById(verificationRecord.user);

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "This verification link is invalid or expired.",
      });
    }

    // Mark the email address as verified
    user.emailVerified = true;
    await user.save();

    // Delete all verification tokens belonging to this user
    await EmailVerificationToken.deleteMany({
      user: user._id,
    });

    return res.status(200).json({
      success: true,
      message: "Email verified successfully! You can now sign in.",
    });
  } catch (error) {
    next(error);
  }
};

// Resend student email verification link
export const resendVerificationEmail = async (req, res, next) => {
  try {
    const normalizedEmail = req.body.email?.trim().toLowerCase();

    // Use the same response to avoid revealing registered accounts
    const genericMessage =
      "If your account needs verification, a new verification email will be sent.";

    // Find the student account
    const user = await User.findOne({
      email: normalizedEmail,
      role: "student",
    });

    if (!user || user.emailVerified) {
      return res.status(200).json({
        success: true,
        message: genericMessage,
      });
    }

    // Remove older verification tokens
    await EmailVerificationToken.deleteMany({
      user: user._id,
    });

    // Generate a new secure token
    const verificationToken = crypto.randomBytes(32).toString("hex");

    // Hash the token before storing it
    const tokenHash = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    // Store the new token with a 24-hour expiry
    await EmailVerificationToken.create({
      user: user._id,
      tokenHash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const clientUrl = (
      process.env.CLIENT_URL || "http://localhost:5173"
    ).replace(/\/$/, "");

    const verificationUrl = `${clientUrl}/verify-email/${verificationToken}`;

    // Send the new verification email
    try {
      await sendEmail({
        to: normalizedEmail,
        subject: "Verify your CS ExitPrep Email",
        text: `Please verify your CS ExitPrep email address using this link:

${verificationUrl}

This link expires in 24 hours.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px;">
            <h2>Verify your CS ExitPrep Email</h2>
            <p>You requested a new email verification link.</p>
            <a
              href="${verificationUrl}"
              style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;"
            >
              Verify Email Address
            </a>
            <p>This link expires in 24 hours.</p>
          </div>
        `,
      });
    } catch (emailError) {
      await EmailVerificationToken.deleteMany({
        user: user._id,
      });

      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    next(error);
  }
};

// Student login

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user and retrieve password hash
    const user = await User.findOne({
      email: email?.trim().toLowerCase(),
    }).select("+passwordHash");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Require email verification for student accounts
    if (user.role === "student" && !user.emailVerified) {
      return res.status(403).json({
        success: false,
        message:
          "Please verify your email address before signing in. Check your inbox for the verification link.",
      });
    }

    // Apply login protection only to admin accounts
    if (user.role === "admin") {
      // Check whether the admin account is temporarily locked
      if (user.loginLockUntil && user.loginLockUntil > new Date()) {
        const remainingMinutes = Math.ceil(
          (user.loginLockUntil - Date.now()) / 60000,
        );

        return res.status(423).json({
          success: false,
          message: `Too many failed login attempts. Please try again in ${remainingMinutes} minute(s).`,
        });
      }

      // Clear an expired lock
      if (user.loginLockUntil && user.loginLockUntil <= new Date()) {
        user.loginLockUntil = null;
        user.failedLoginAttempts = 0;
        await user.save();
      }
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "This account is inactive.",
      });
    }

    // Compare passwords
    const isPasswordCorrect = await bcrypt.compare(password, user.passwordHash);

    // Handle incorrect password
    if (!isPasswordCorrect) {
      if (user.role === "admin") {
        user.failedLoginAttempts += 1;

        // Lock account after 5 consecutive failures
        if (user.failedLoginAttempts >= 5) {
          user.loginLockUntil = new Date(Date.now() + 15 * 60 * 1000);

          await user.save();

          return res.status(423).json({
            success: false,
            message:
              "Too many failed login attempts. Your admin account is locked for 15 minutes.",
          });
        }

        await user.save();
      }

      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Reset admin login protection after successful login
    if (user.role === "admin") {
      user.failedLoginAttempts = 0;
      user.loginLockUntil = null;
    }

    // Update login activity
    user.lastLoginAt = new Date();
    user.lastActiveAt = new Date();

    await user.save();

    // Generate authentication token
    const token = generateToken(user._id);

    // Store token in HttpOnly cookie
    setTokenCookie(res, token);

    // Send response
    res.status(200).json({
      success: true,
      message: "Login successful!",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// GOOGLE STUDENT LOGIN
// ========================================

export const googleLogin = async (req, res, next) => {
  try {
    const { credential } = req.body;

    // Check that Google provided an ID token
    if (!credential || typeof credential !== "string") {
      return res.status(400).json({
        success: false,
        message: "Google authentication token is required.",
      });
    }

    // Verify the token with Google
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    // Require a verified Google email
    if (!payload || !payload.email || payload.email_verified !== true) {
      return res.status(401).json({
        success: false,
        message: "Google account email could not be verified.",
      });
    }

    const normalizedEmail = payload.email.trim().toLowerCase();

    // Find an existing account
    let user = await User.findOne({
      email: normalizedEmail,
    });

    // Never allow Google login for administrator accounts
    if (user && user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Administrators must sign in using their password.",
      });
    }

    // Create a new student account if one does not exist
    if (!user) {
      const randomPassword = crypto.randomBytes(32).toString("hex");
      const passwordHash = await bcrypt.hash(randomPassword, 12);

      user = await User.create({
        fullName: payload.name || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        passwordHash,
        emailVerified: true,
        role: "student",
      });
    }

    // Check whether the account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "This account is inactive.",
      });
    }

    // Mark the verified Google email as verified
    user.emailVerified = true;

    // Update login activity
    user.lastLoginAt = new Date();
    user.lastActiveAt = new Date();

    await user.save();

    // Generate the same authentication token used by normal login
    const token = generateToken(user._id);

    // Store token in the existing HTTP-only cookie
    setTokenCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Google login successful!",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    // Invalid Google tokens should return an authentication error
    if (
      error.message?.includes("Token used too late") ||
      error.message?.includes("Invalid token") ||
      error.message?.includes("Wrong number of segments")
    ) {
      return res.status(401).json({
        success: false,
        message: "Google authentication failed. Please try again.",
      });
    }

    next(error);
  }
};

// Get current authenticated user
export const getMe = (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      fullName: req.user.fullName,
      email: req.user.email,
      role: req.user.role,
      university: req.user.university,
    },
  });
};
// Student logout
export const logoutUser = (req, res) => {
  const isProduction = process.env.NODE_ENV === "production";

  // Remove authentication cookie
  res.clearCookie("token", {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
  });

  // Send logout response
  res.status(200).json({
    success: true,
    message: "Logout successful!",
  });
};
// Get student profile
export const getStudentProfile = async (req, res, next) => {
  try {
    const user = req.user;

    res.status(200).json({
      success: true,
      profile: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        university: user.university,
        studentId: user.studentId,
        graduationYear: user.graduationYear,
        targetExamDate: user.targetExamDate,
        dailyStudyMinutes: user.dailyStudyMinutes,
        learningMode: user.learningMode,
        diagnosticCompleted: user.diagnosticCompleted,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Update student profile and learning preferences
export const updateStudentProfile = async (req, res, next) => {
  try {
    const { fullName, email, dailyStudyMinutes, learningMode } = req.body;

    // Validate full name
    if (
      typeof fullName !== "string" ||
      fullName.trim().length < 2 ||
      fullName.trim().length > 80
    ) {
      return res.status(400).json({
        success: false,
        message: "Full name must be between 2 and 80 characters.",
      });
    }

    // Validate email
    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    // Validate daily study time if provided
    if (
      dailyStudyMinutes !== undefined &&
      (!Number.isInteger(dailyStudyMinutes) ||
        dailyStudyMinutes < 15 ||
        dailyStudyMinutes > 600)
    ) {
      return res.status(400).json({
        success: false,
        message: "Daily study time must be between 15 and 600 minutes.",
      });
    }

    // Validate learning mode if provided
    if (
      learningMode !== undefined &&
      !["practice", "reading", "exam"].includes(learningMode)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid learning mode.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check whether another account uses this email
    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user._id },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email address is already registered.",
      });
    }

    // Find authenticated student
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Student account not found.",
      });
    }

    // Update profile information
    user.fullName = fullName.trim();
    user.email = normalizedEmail;

    // Update preferences only when provided
    if (dailyStudyMinutes !== undefined) {
      user.dailyStudyMinutes = dailyStudyMinutes;
    }

    if (learningMode !== undefined) {
      user.learningMode = learningMode;
    }

    await user.save();

    // Return updated profile
    res.status(200).json({
      success: true,
      message: "Profile and preferences updated successfully!",
      profile: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        university: user.university,
        studentId: user.studentId,
        graduationYear: user.graduationYear,
        dailyStudyMinutes: user.dailyStudyMinutes,
        learningMode: user.learningMode,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// CHANGE STUDENT PASSWORD
// ========================================

export const changeStudentPassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validate required fields
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "All password fields are required.",
      });
    }

    // Validate new password length
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must contain at least 8 characters.",
      });
    }

    // Confirm new passwords match
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match.",
      });
    }

    // Retrieve the authenticated user's password hash
    const user = await User.findById(req.user._id).select("+passwordHash");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Student account not found.",
      });
    }

    // Verify current password
    const isCurrentPasswordCorrect = await bcrypt.compare(
      currentPassword,
      user.passwordHash,
    );

    if (!isCurrentPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    // Hash the new password
    user.passwordHash = await bcrypt.hash(newPassword, 12);

    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully!",
    });
  } catch (error) {
    next(error);
  }
};
// ========================================
// REQUEST PASSWORD RESET
// ========================================

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({
      email: email?.trim().toLowerCase(),
    });

    // Always return the same message to protect account privacy
    const message =
      "If an account with that email exists, a password reset link has been sent.";

    if (!user) {
      return res.status(200).json({
        success: true,
        message,
      });
    }

    // Remove any previous reset tokens for this user
    await PasswordResetToken.deleteMany({
      user: user._id,
    });

    // Generate a secure random token
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Store only the hashed token in the database
    const tokenHash = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    await PasswordResetToken.create({
      user: user._id,
      tokenHash,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    // Build the reset link
    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

    // Send the reset email
    await sendEmail({
      to: user.email,
      subject: "CS ExitPrep Password Reset",
      text: `Use this link to reset your password: ${resetUrl}. This link expires in 15 minutes.`,
      html: `
        <h2>CS ExitPrep Password Reset</h2>
        <p>We received a request to reset your password.</p>
        <p>
          <a href="${resetUrl}">Reset My Password</a>
        </p>
        <p>This link expires in 15 minutes.</p>
        <p>If you did not request this, you can ignore this email.</p>
      `,
    });

    return res.status(200).json({
      success: true,
      message,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// RESET PASSWORD
// ========================================

export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!password || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    // Hash the token received from the reset link
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    // Find a valid, unexpired reset token
    const resetRecord = await PasswordResetToken.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    });

    if (!resetRecord) {
      return res.status(400).json({
        success: false,
        message: "This password reset link is invalid or expired.",
      });
    }

    const user = await User.findById(resetRecord.user);

    if (!user) {
      await PasswordResetToken.deleteMany({
        user: resetRecord.user,
      });

      return res.status(400).json({
        success: false,
        message: "This password reset link is invalid or expired.",
      });
    }

    // Save the new password securely
    user.passwordHash = await bcrypt.hash(password, 12);
    await user.save();

    // Delete all reset tokens for this user
    await PasswordResetToken.deleteMany({
      user: user._id,
    });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now log in.",
    });
  } catch (error) {
    next(error);
  }
};
