
import { useEffect, useState } from "react";
import "./Settings.css";

import {
  getStudentProfile,
  updateStudentProfile,
  changeStudentPassword,
} from "../services/api";

function Settings() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [studyGoal, setStudyGoal] = useState("2");
  const [learningMode, setLearningMode] = useState("practice");
  const [saved, setSaved] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Load student profile
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await getStudentProfile();

        setFullName(response.profile.fullName || "");
        setEmail(response.profile.email || "");

        setStudyGoal(
          String(Math.round((response.profile.dailyStudyMinutes || 60) / 60))
        );

        setLearningMode(response.profile.learningMode || "practice");
      } catch (error) {
        console.error("Failed to load student profile:", error);
      }
    };

    loadProfile();
  }, []);

  // Save profile and preferences
  const handleSave = async () => {
    setIsSaving(true);
    setSaved(false);
    setSaveError("");

    try {
      const response = await updateStudentProfile({
        fullName,
        email,
        dailyStudyMinutes: Number(studyGoal) * 60,
        learningMode,
      });

      setFullName(response.profile.fullName);
      setEmail(response.profile.email);

      setStudyGoal(
        String(Math.round((response.profile.dailyStudyMinutes || 60) / 60))
      );

      setLearningMode(response.profile.learningMode || "practice");

      setSaved(true);
    } catch (error) {
      setSaveError(error.message || "Failed to update your profile.");
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate password strength
  const getPasswordStrength = () => {
    if (!newPassword) return 0;

    let score = 0;

    if (newPassword.length >= 8) score++;
    if (/[A-Z]/.test(newPassword)) score++;
    if (/[a-z]/.test(newPassword)) score++;
    if (/[0-9]/.test(newPassword)) score++;
    if (/[^A-Za-z0-9]/.test(newPassword)) score++;

    return score;
  };

  const passwordStrength = getPasswordStrength();

  const getStrengthLabel = () => {
    if (!newPassword) return "";
    if (passwordStrength <= 2) return "Weak";
    if (passwordStrength <= 4) return "Medium";
    return "Strong";
  };

  // Change student password
  const handleChangePassword = async (e) => {
    e.preventDefault();

    setPasswordSuccess("");
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "Your new password must be different from your current password."
      );
      return;
    }

    setIsChangingPassword(true);

    try {
      const response = await changeStudentPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      setPasswordSuccess(
        response.message || "Password changed successfully!"
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
    } catch (error) {
      setPasswordError(error.message || "Failed to change password.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="settings-page">
      {/* Page Heading */}
      <div className="settings-heading">
        <div>
          <span className="settings-eyebrow">PERSONALIZATION</span>
          <h1>Settings & Preferences</h1>
          <p>Customize your learning environment and account information.</p>
        </div>

        <div className="settings-heading-icon">⚙️</div>
      </div>

      {/* Settings Layout */}
      <div className="settings-layout">
        <div className="settings-main">
          {/* Profile Section */}
          <section className="settings-card profile-settings">
            <div className="settings-section-heading">
              <div className="settings-section-icon blue-icon">👤</div>
              <div>
                <h2>Profile Information</h2>
                <p>Manage your personal account details.</p>
              </div>
            </div>

            <div className="profile-avatar">
              <div className="avatar-circle">CS</div>
              <div>
                <h3>Your Profile</h3>
                <p>Student Account</p>
              </div>
            </div>

            <div className="settings-fields">
              <div className="settings-field">
                <label htmlFor="fullName">Full Name</label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setSaved(false);
                  }}
                  placeholder="Enter your full name"
                />
              </div>

              <div className="settings-field">
                <label htmlFor="email">Email Address</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setSaved(false);
                  }}
                  placeholder="Enter your email address"
                />
              </div>
            </div>

            <div className="settings-card-footer">
              <span>Keep your account information up to date.</span>

              <button
                className="settings-save"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>

            {saved && (
              <p className="settings-success">
                ✓ Changes saved successfully.
              </p>
            )}

            {saveError && <p className="settings-error">{saveError}</p>}
          </section>

          {/* Change Password */}
          <section className="settings-card password-settings">
            <div className="settings-section-heading">
              <div className="settings-section-icon purple-icon">🔒</div>
              <div>
                <h2>Change Password</h2>
                <p>Keep your student account secure.</p>
              </div>
            </div>

            <form onSubmit={handleChangePassword}>
              <div className="settings-fields">
                {/* Current Password */}
                <div className="settings-field">
                  <label htmlFor="currentPassword">
                    Current Password
                  </label>

                  <div className="password-input-wrapper">
                    <input
                      id="currentPassword"
                      type={showCurrentPassword ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      autoComplete="current-password"
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() =>
                        setShowCurrentPassword(!showCurrentPassword)
                      }
                    >
                      {showCurrentPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div className="settings-field">
                  <label htmlFor="newPassword">New Password</label>

                  <div className="password-input-wrapper">
                    <input
                      id="newPassword"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  {/* Password Strength */}
                  {newPassword && (
                    <div className="password-strength">
                      <div className="password-strength-header">
                        <span>Password strength</span>
                        <strong className={`strength-${getStrengthLabel().toLowerCase()}`}>
                          {getStrengthLabel()}
                        </strong>
                      </div>

                      <div className="password-strength-bars">
                        {[1, 2, 3, 4, 5].map((level) => (
                          <span
                            key={level}
                            className={
                              level <= passwordStrength
                                ? `strength-bar active strength-${getStrengthLabel().toLowerCase()}`
                                : "strength-bar"
                            }
                          />
                        ))}
                      </div>

                      <small>
                        Use uppercase and lowercase letters, numbers, and
                        symbols for a stronger password.
                      </small>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div className="settings-field">
                  <label htmlFor="confirmPassword">
                    Confirm New Password
                  </label>

                  <div className="password-input-wrapper">
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Enter new password again"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                    >
                      {showConfirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  {confirmPassword && (
                    <small
                      className={
                        newPassword === confirmPassword
                          ? "password-match"
                          : "password-mismatch"
                      }
                    >
                      {newPassword === confirmPassword
                        ? "✓ Passwords match"
                        : "Passwords do not match"}
                    </small>
                  )}
                </div>
              </div>

              <div className="password-form-footer">
                <button
                  type="submit"
                  className="settings-save"
                  disabled={
                    isChangingPassword ||
                    !currentPassword ||
                    !newPassword ||
                    !confirmPassword ||
                    newPassword !== confirmPassword ||
                    newPassword.length < 8
                  }
                >
                  {isChangingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>

              {passwordSuccess && (
                <p className="settings-success">{passwordSuccess}</p>
              )}

              {passwordError && (
                <p className="settings-error">{passwordError}</p>
              )}
            </form>
          </section>

          {/* Learning Preferences */}
          <section className="settings-card">
            <div className="settings-section-heading">
              <div className="settings-section-icon purple-icon">🎯</div>
              <div>
                <h2>Learning Preferences</h2>
                <p>Set goals that support your exam preparation.</p>
              </div>
            </div>

            <div className="settings-fields">
              <div className="settings-field">
                <label htmlFor="studyGoal">Daily Study Goal</label>
                <select
                  id="studyGoal"
                  value={studyGoal}
                  onChange={(e) => setStudyGoal(e.target.value)}
                >
                  <option value="1">1 hour per day</option>
                  <option value="2">2 hours per day</option>
                  <option value="3">3 hours per day</option>
                  <option value="4">4 hours per day</option>
                </select>

                <small>Choose a daily target for your preparation.</small>
              </div>

              <div className="settings-field">
                <label htmlFor="learningMode">Preferred Learning Mode</label>
                <select
                  id="learningMode"
                  value={learningMode}
                  onChange={(e) => setLearningMode(e.target.value)}
                >
                  <option value="practice">Practice Questions</option>
                  <option value="reading">Reading Lessons</option>
                  <option value="exam">Mock Exams</option>
                </select>

                <small>Choose how you prefer to study.</small>
              </div>
            </div>
          </section>
        </div>

        {/* Right Information Panel */}
        <aside className="settings-sidebar">
          <div className="settings-tip-card">
            <span className="tip-icon">💡</span>
            <span className="tip-label">STUDY SMARTER</span>
            <h3>Small steps. Big results.</h3>
            <p>
              Consistent daily study sessions can help you build confidence and
              prepare effectively for your exit exam.
            </p>
          </div>

          <div className="settings-info-card">
            <h3>Account Overview</h3>

            <div className="account-info-row">
              <span>Account Type</span>
              <strong>Student</strong>
            </div>

            <div className="account-info-row">
              <span>Platform</span>
              <strong>CS ExitPrep</strong>
            </div>

            <div className="account-info-row">
              <span>Study Goal</span>
              <strong>{studyGoal} hours/day</strong>
            </div>
          </div>

          <div className="settings-security-note">
            <span>🔒</span>
            <p>
              Your password is securely protected. Never share it with anyone.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default Settings;
