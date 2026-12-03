import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import "./Login.css";
import { forgotPassword, resendVerificationEmail } from "../services/api";

function Login() {
  const { login, googleLogin, register } = useAuth();

  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [registrationMessage, setRegistrationMessage] = useState("");

  const [resendMessage, setResendMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMessage, setForgotMessage] = useState("");

  const isLogin = mode === "login";
  // Calculate password strength
  const getPasswordStrength = (value) => {
    if (!value) return "";

    let score = 0;

    if (value.length >= 8) score++;
    if (/[A-Z]/.test(value)) score++;
    if (/[a-z]/.test(value)) score++;
    if (/[0-9]/.test(value)) score++;
    if (/[^A-Za-z0-9]/.test(value)) score++;

    if (score <= 2) return "Weak";
    if (score <= 4) return "Medium";
    return "Strong";
  };

  const passwordStrength = getPasswordStrength(password);

  // Handle Google Sign-In
const handleGoogleSuccess = async (credentialResponse) => {
  setError("");
  setLoading(true);

  try {
    if (!credentialResponse.credential) {
      throw new Error("Google did not provide a valid credential.");
    }

    await googleLogin(credentialResponse.credential);
  } catch (error) {
    setError(error.message || "Google login failed. Please try again.");
  } finally {
    setLoading(false);
  }
};

const handleSubmit = async (event) => {
  event.preventDefault();

  setError("");

  if (!isLogin && password !== confirmPassword) {
    setError("Passwords do not match. Please try again.");
    return;
  }

  if (!isLogin && !/^[a-z0-9._%+-]+@gmail\.com$/i.test(email.trim())) {
    setError(
      "Please register using a valid Gmail address ending in @gmail.com.",
    );
    return;
  }

  setLoading(true);

  try {
    if (isLogin) {
      await login(email, password);
    } else {
      const response = await register(fullName, email, password);

      setRegistrationMessage(response.message);
      setMode("login");
      setPassword("");
      setConfirmPassword("");
    }
  } catch (error) {
    setError(error.message);
  } finally {
    setLoading(false);
  }
};

  const handleForgotPassword = async (event) => {
    event.preventDefault();

    setError("");
    setForgotMessage("");
    setLoading(true);

    try {
      const response = await forgotPassword(forgotEmail);

      setForgotMessage(response.message);
    } catch (error) {
      setError(
        error.message || "Unable to process your request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Resend email verification link
  const handleResendVerification = async () => {
    setError("");
    setResendMessage("");
    setLoading(true);

    try {
      const response = await resendVerificationEmail(email);

      setResendMessage(response.message);
    } catch (error) {
      setError(error.message || "Unable to resend verification email.");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setError("");
    setRegistrationMessage("");
    setPassword("");
    setConfirmPassword("");
  };

  return (
    <div className="login-page">
      {showForgotPassword ? (
        <div className="login-card">
          <div className="login-brand">
            <img
              src="/CSexitprep.png"
              alt="CS ExitPrep"
              className="login-logo"
            />
            <h1>CS ExitPrep</h1>
            <span>YOUR PATH TO EXAM SUCCESS</span>
          </div>

          <div className="login-heading">
            <h2>Forgot Password?</h2>
            <p>Enter your Gmail address to receive a password reset link.</p>
          </div>

          <form onSubmit={handleForgotPassword}>
            <label>Email Address</label>
            <input
              type="email"
              placeholder="student@gmail.com"
              value={forgotEmail}
              onChange={(event) => setForgotEmail(event.target.value)}
              required
            />

            {error && <p className="login-error">{error}</p>}

            {forgotMessage && <p className="login-success">{forgotMessage}</p>}

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>

          <p className="auth-switch">
            Remember your password?
            <button
              type="button"
              onClick={() => {
                setShowForgotPassword(false);
                setError("");
                setForgotMessage("");
              }}
            >
              Back to Sign In
            </button>
          </p>
        </div>
      ) : (
        <div className="login-card">
          <div className="login-brand">
            <img
              src="/CSexitprep.png"
              alt="CS ExitPrep"
              className="login-logo"
            />

            <h1>CS ExitPrep</h1>
            <span>YOUR PATH TO EXAM SUCCESS</span>
          </div>

          <div className="login-heading">
            <h2>{isLogin ? "Welcome Back!" : "Create Your Account"}</h2>

            <p>
              {isLogin
                ? "Continue your journey toward exam success."
                : "Start preparing for your Computer Science Exit Exam."}
            </p>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={isLogin ? "active" : ""}
              onClick={() => switchMode("login")}
            >
              Sign In
            </button>

            <button
              type="button"
              className={!isLogin ? "active" : ""}
              onClick={() => switchMode("register")}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <>
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  minLength={2}
                  maxLength={80}
                  required
                />
              </>
            )}

            <input
              type="email"
              placeholder={isLogin ? "Enter your email" : "student@gmail.com"}
              value={email}
              onChange={(event) => {
                const value = event.target.value;
                setEmail(value);

                if (/^[a-z0-9._%+-]+@gmail\.com$/i.test(value.trim())) {
                  setError("");
                }
              }}
              required
            />

            <label>Password</label>

            <div className="password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={isLogin ? undefined : 8}
                maxLength={72}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {isLogin && (
              <div className="forgot-password-link">
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(true);
                    setForgotEmail(email);
                    setError("");
                    setForgotMessage("");
                  }}
                >
                  Forgot Password?
                </button>
              </div>
            )}
            {/* Confirm Password - Registration Only */}
            {!isLogin && (
              <>
                <label>Confirm Password</label>
                <div className="password-wrapper">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Enter your password again"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    minLength={8}
                    maxLength={72}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </>
            )}

            {/* Password Strength Indicator */}
            {!isLogin && password && (
              <div className="password-strength">
                <div className="password-strength-info">
                  <span>Password Strength</span>
                  <strong
                    className={`strength-${passwordStrength.toLowerCase()}`}
                  >
                    {passwordStrength}
                  </strong>
                </div>

                <div className="strength-track">
                  <div
                    className={`strength-fill strength-${passwordStrength.toLowerCase()}`}
                  ></div>
                </div>
              </div>
            )}

            {error && <p className="login-error">{error}</p>}

            {isLogin && error.toLowerCase().includes("verify your email") && (
              <button
                type="button"
                className="resend-verification-button"
                onClick={handleResendVerification}
                disabled={loading || !email.trim()}
              >
                {loading ? "Sending..." : "Resend Verification Email"}
              </button>
            )}

            {resendMessage && <p className="login-success">{resendMessage}</p>}

            {registrationMessage && (
              <p className="login-success">{registrationMessage}</p>
            )}

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : isLogin
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </form>

          <div className="auth-divider">
            <span>OR</span>
          </div>

          <div className="google-login-container">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => {
                setError("Google login failed. Please try again.");
              }}
              theme="outline"
              size="large"
              text="continue_with"
              shape="rectangular"
              width="320"
            />
          </div>

          <p className="auth-switch">
            {isLogin ? "Don't have an account?" : "Already have an account?"}

            <button
              type="button"
              onClick={() => switchMode(isLogin ? "register" : "login")}
            >
              {isLogin ? "Sign Up" : "Sign In"}
            </button>
          </p>

          <p className="login-footer">
            © 2026 CS ExitPrep. All rights reserved.
          </p>
        </div>
      )}
    </div>
  );
}

export default Login;
