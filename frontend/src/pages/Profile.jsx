
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import { apiRequest } from "../services/api";
import "../App.css";

function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch Profile
  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/users/profile");

      setProfile(response.data.user);
      setName(response.data.user.name);
    } catch (err) {
      setError(err.message || "Unable to load profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  // Update Profile
  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await apiRequest("/users/profile", {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });

      setProfile(response.data.user);
      setName(response.data.user.name);

      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update profile");
    } finally {
      setSaving(false);
    }
  };

  // Change Password
  const handlePasswordChange = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from current password.");
      return;
    }

    try {
      setChangingPassword(true);

      const response = await apiRequest("/auth/password/change", {
        method: "PATCH",
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      setSuccess(
        response.message || "Password changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Unable to change password");
    } finally {
      setChangingPassword(false);
    }
  };

  // Loading State
  if (loading) {
    return (
      <div className="app-container">
        <Sidebar />

        <main className="main-content profile-page">
          <p>Loading profile...</p>
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content profile-page">

        {/* Page Header */}
        <div className="page-header">
          <h1>My Profile</h1>
          <p>
            Manage your personal information and account security.
          </p>
        </div>

        {/* Success and Error Messages */}
        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            {success}
          </div>
        )}

        {!profile ? (
          <div className="content-card">
            <p>Profile information is unavailable.</p>

            <button onClick={loadProfile}>
              Retry
            </button>
          </div>
        ) : (
          <>

            {/* Personal Information */}
            <section className="content-card profile-card">

              <div className="section-header">
                <div>
                  <h2>Personal Information</h2>
                  <p>
                    View and update your profile details.
                  </p>
                </div>
              </div>

              <div className="profile-details">

                <div className="profile-avatar">
                  {profile.name?.charAt(0).toUpperCase()}
                </div>

                <div>
                  <h3>{profile.name}</h3>
                  <p>{profile.email}</p>

                  <span className="profile-role">
                    {profile.role}
                  </span>
                </div>

              </div>

              <form
                onSubmit={handleProfileUpdate}
                className="profile-form"
              >

                <div className="form-group">
                  <label htmlFor="profile-name">
                    Full Name
                  </label>

                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="profile-email">
                    Email Address
                  </label>

                  <input
                    id="profile-email"
                    type="email"
                    value={profile.email}
                    readOnly
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                >
                  {saving ? "Saving..." : "Update Profile"}
                </button>

              </form>

            </section>

            {/* Change Password */}
            <section className="content-card">

              <div className="section-header">
                <div>
                  <h2>Change Password</h2>
                  <p>
                    Update your password to keep your account secure.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handlePasswordChange}
                className="profile-form"
              >

                <div className="form-group">
                  <label htmlFor="current-password">
                    Current Password
                  </label>

                  <input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) =>
                      setCurrentPassword(e.target.value)
                    }
                    autoComplete="current-password"
                    maxLength={72}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="new-password">
                    New Password
                  </label>

                  <input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) =>
                      setNewPassword(e.target.value)
                    }
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    required
                  />

                  <small>
                    Minimum 8 characters with uppercase, lowercase
                    and a number.
                  </small>
                </div>

                <div className="form-group">
                  <label htmlFor="confirm-password">
                    Confirm New Password
                  </label>

                  <input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    maxLength={72}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={changingPassword}
                >
                  {changingPassword
                    ? "Changing..."
                    : "Change Password"}
                </button>

              </form>

            </section>

            {/* Account Information */}
            <section className="content-card">

              <h2>Account Information</h2>

              <div className="account-info">

                <p>
                  <strong>Account Status:</strong>{" "}
                  {profile.isActive ? "Active" : "Inactive"}
                </p>

                <p>
                  <strong>Account Role:</strong>{" "}
                  {profile.role}
                </p>

                <p>
                  <strong>Account Created:</strong>{" "}
                  {profile.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString()
                    : "Not available"}
                </p>

              </div>

            </section>

          </>
        )}

      </main>
    </div>
  );
}

export default Profile;
