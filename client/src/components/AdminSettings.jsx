
import { useEffect, useState } from "react";

import {
  getAdminProfile,
  updateAdminProfile,
  changeAdminPassword,
} from "../services/api";

import "./AdminSettings.css";

const AdminSettings = () => {
  const [profile, setProfile] = useState({
    fullName: "",
    email: "",
  });

  const [originalProfile, setOriginalProfile] = useState({
    fullName: "",
    email: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Password form state
const [passwordData, setPasswordData] = useState({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});

const [passwordSaving, setPasswordSaving] = useState(false);
const [passwordError, setPasswordError] = useState("");
const [passwordSuccess, setPasswordSuccess] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getAdminProfile();

        const adminProfile = {
          fullName: response.profile.fullName || "",
          email: response.profile.email || "",
        };

        setProfile(adminProfile);
        setOriginalProfile(adminProfile);
      } catch (err) {
        setError(err.message || "Failed to load admin profile.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSuccess("");
    setError("");
  };

  // Handle password form changes
const handlePasswordChange = (event) => {
  const { name, value } = event.target;

  setPasswordData((previous) => ({
    ...previous,
    [name]: value,
  }));

  setPasswordError("");
  setPasswordSuccess("");
};

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!profile.fullName.trim() || !profile.email.trim()) {
      setError("Please complete all fields.");
      return;
    }

    try {
      setSaving(true);

      const response = await updateAdminProfile({
        fullName: profile.fullName.trim(),
        email: profile.email.trim(),
      });

      const updatedProfile = {
        fullName: response.profile.fullName,
        email: response.profile.email,
      };

      setProfile(updatedProfile);
      setOriginalProfile(updatedProfile);

      setSuccess(
        response.message || "Profile updated successfully."
      );
    } catch (err) {
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setProfile(originalProfile);
    setError("");
    setSuccess("");
  };

  // Submit password change
const handlePasswordSubmit = async (event) => {
  event.preventDefault();

  setPasswordError("");
  setPasswordSuccess("");

  const {
    currentPassword,
    newPassword,
    confirmPassword,
  } = passwordData;

  if (!currentPassword || !newPassword || !confirmPassword) {
    setPasswordError("Please complete all password fields.");
    return;
  }

  if (newPassword.length < 8 || newPassword.length > 128) {
    setPasswordError(
      "New password must contain between 8 and 128 characters."
    );
    return;
  }

  if (newPassword !== confirmPassword) {
    setPasswordError("New passwords do not match.");
    return;
  }

  if (currentPassword === newPassword) {
    setPasswordError(
      "New password must be different from your current password."
    );
    return;
  }

  try {
    setPasswordSaving(true);

    const response = await changeAdminPassword(passwordData);

    setPasswordSuccess(
      response.message || "Password changed successfully."
    );

    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  } catch (err) {
    setPasswordError(
      err.message || "Failed to change password."
    );
  } finally {
    setPasswordSaving(false);
  }
};

  const hasChanges =
    profile.fullName !== originalProfile.fullName ||
    profile.email !== originalProfile.email;

  if (loading) {
    return (
      <div className="admin-settings-loading">
        <div className="settings-spinner" />
        <p>Loading admin settings...</p>
      </div>
    );
  }

  return (
    <div className="admin-settings">
      <div className="settings-header">
        <div>
          <span className="settings-eyebrow">ACCOUNT MANAGEMENT</span>
          <h2>Admin Settings</h2>
          <p>Manage your administrator profile information.</p>
        </div>

        <div className="settings-header-icon">⚙️</div>
      </div>

      <div className="settings-content">
        <div className="settings-profile-card">
          <div className="settings-avatar">
            {profile.fullName.charAt(0).toUpperCase() || "A"}
          </div>

          <div>
            <h3>{profile.fullName}</h3>
            <p>{profile.email}</p>
            <span className="settings-role">Administrator</span>
          </div>
        </div>

        <form
          className="settings-form-card"
          onSubmit={handleSubmit}
        >
          <div className="settings-card-heading">
            <div>
              <h3>Profile Information</h3>
              <p>Update your account details below.</p>
            </div>
            <span>👤</span>
          </div>

          {error && (
            <div className="settings-message error">
              {error}
            </div>
          )}

          {success && (
            <div className="settings-message success">
              {success}
            </div>
          )}

          <div className="settings-form-group">
            <label htmlFor="admin-fullName">Full Name</label>

            <input
              id="admin-fullName"
              type="text"
              name="fullName"
              value={profile.fullName}
              onChange={handleChange}
              minLength={2}
              maxLength={80}
              required
              placeholder="Enter your full name"
            />
          </div>

          <div className="settings-form-group">
            <label htmlFor="admin-email">Email Address</label>

            <input
              id="admin-email"
              type="email"
              name="email"
              value={profile.email}
              onChange={handleChange}
              required
              placeholder="Enter your email address"
            />

            <small>
              Your email address must be unique.
            </small>
          </div>

          <div className="settings-form-actions">
            <button
              type="button"
              className="settings-reset-button"
              onClick={handleReset}
              disabled={!hasChanges || saving}
            >
              Reset
            </button>

            <button
              type="submit"
              className="settings-save-button"
              disabled={!hasChanges || saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>

                {/* CHANGE PASSWORD FORM */}
        <form
          className="settings-form-card settings-password-card"
          onSubmit={handlePasswordSubmit}
        >
          <div className="settings-card-heading">
            <div>
              <h3>Change Password</h3>
              <p>Update your administrator account password.</p>
            </div>
            <span>🔐</span>
          </div>

          {passwordError && (
            <div className="settings-message error">
              {passwordError}
            </div>
          )}

          {passwordSuccess && (
            <div className="settings-message success">
              {passwordSuccess}
            </div>
          )}

          <div className="settings-form-group">
            <label htmlFor="currentPassword">
              Current Password
            </label>

            <input
              id="currentPassword"
              type="password"
              name="currentPassword"
              value={passwordData.currentPassword}
              onChange={handlePasswordChange}
              autoComplete="current-password"
              required
              placeholder="Enter your current password"
            />
          </div>

          <div className="settings-form-group">
            <label htmlFor="newPassword">
              New Password
            </label>

            <input
              id="newPassword"
              type="password"
              name="newPassword"
              value={passwordData.newPassword}
              onChange={handlePasswordChange}
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              required
              placeholder="Enter your new password"
            />

            <small>
              Use at least 8 characters.
            </small>
          </div>

          <div className="settings-form-group">
            <label htmlFor="confirmPassword">
              Confirm New Password
            </label>

            <input
              id="confirmPassword"
              type="password"
              name="confirmPassword"
              value={passwordData.confirmPassword}
              onChange={handlePasswordChange}
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              required
              placeholder="Confirm your new password"
            />
          </div>

          <div className="settings-form-actions">
            <button
              type="submit"
              className="settings-save-button"
              disabled={passwordSaving}
            >
              {passwordSaving
                ? "Updating Password..."
                : "Update Password"}
            </button>
          </div>
        </form>

        <div className="settings-security-card">
          <div className="settings-security-icon">🔒</div>
          <div>
            <h3>Account Security</h3>
            <p>
              Your password is securely stored as a hash and is
              never displayed in your profile settings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
