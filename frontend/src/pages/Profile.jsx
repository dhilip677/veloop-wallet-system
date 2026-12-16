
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

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const response = await apiRequest("/users/profile");
      const user = response?.data?.user;

      if (!user) {
        throw new Error("Profile information is unavailable.");
      }

      setProfile(user);
      setName(user.name || "");
    } catch (err) {
      setError(err.message || "Unable to load profile.");
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const fetchProfile = async () => {
      try {
        const response = await apiRequest("/users/profile");
        const user = response?.data?.user;

        if (!user) {
          throw new Error("Profile information is unavailable.");
        }

        if (cancelled) return;

        setProfile(user);
        setName(user.name || "");
        setError("");
        setSuccess("");
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load profile.");
          setProfile(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await apiRequest("/users/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name: trimmedName,
        }),
      });

      const updatedUser = response?.data?.user;

      if (!updatedUser) {
        throw new Error("Unable to retrieve updated profile.");
      }

      setProfile(updatedUser);
      setName(updatedUser.name || trimmedName);

      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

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

    if (newPassword.length < 8 || newPassword.length > 72) {
      setError("Password must contain between 8 and 72 characters.");
      return;
    }

    const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

    if (!passwordPattern.test(newPassword)) {
      setError(
        "Password must include uppercase, lowercase and at least one number."
      );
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
        response?.message || "Password changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Unable to change password.");
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="app-container">
        <Sidebar />

        <main className="main-content profile-page">
          <div className="content-card profile-loading">
            <p>Loading profile...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content profile-page">
        <div className="page-header">
          <h1>My Profile</h1>
          <p>
            Manage your personal information and account security.
          </p>
        </div>

        {error && (
          <div className="vl-alert vl-alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="vl-alert vl-alert-success" role="status">
            <span>{success}</span>
          </div>
        )}

        {!profile ? (
          <div className="content-card profile-empty-state">
            <h2>Profile Unavailable</h2>
            <p>
              We could not load your profile information.
              Please try again.
            </p>

            <button
              type="button"
              onClick={loadProfile}
              disabled={loading}
            >
              {loading ? "Loading..." : "Retry"}
            </button>
          </div>
        ) : (
          <>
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
                  {profile.name?.charAt(0)?.toUpperCase() || "U"}
                </div>

                <div className="profile-user-info">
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
                    autoComplete="name"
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
                    value={profile.email || ""}
                    readOnly
                  />

                  <small>
                    Your registered email address cannot be changed here.
                  </small>
                </div>

                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                >
                  {saving ? "Saving..." : "Update Profile"}
                </button>
              </form>
            </section>

            <section className="content-card profile-password-card">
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
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    changingPassword ||
                    !currentPassword ||
                    !newPassword ||
                    !confirmPassword
                  }
                >
                  {changingPassword
                    ? "Changing..."
                    : "Change Password"}
                </button>
              </form>
            </section>

            <section className="content-card profile-account-card">
              <div className="section-header">
                <div>
                  <h2>Account Information</h2>
                  <p>
                    Your account status and registration details.
                  </p>
                </div>
              </div>

              <div className="account-info">
                <p>
                  <strong>Account Status:</strong>{" "}
                  <span
                    className={`vl-status ${
                      profile.isActive
                        ? "vl-status-success"
                        : "vl-status-danger"
                    }`}
                  >
                    {profile.isActive ? "Active" : "Inactive"}
                  </span>
                </p>

                <p>
                  <strong>Account Role:</strong>{" "}
                  <span className="profile-account-role">
                    {profile.role || "Not available"}
                  </span>
                </p>

                <p>
                  <strong>Account Created:</strong>{" "}
                  {profile.createdAt &&
                  !Number.isNaN(new Date(profile.createdAt).getTime())
                    ? new Date(profile.createdAt).toLocaleDateString("en-IN")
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
