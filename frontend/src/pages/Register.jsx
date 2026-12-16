
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Wallet,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle
} from "lucide-react";

import { apiRequest } from "../services/api";
import "./Register.css";

function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setError("Name must contain 2 to 100 characters.");
      return;
    }

    if (!trimmedEmail || trimmedEmail.length > 254) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8 || password.length > 72) {
      setError("Password must contain 8 to 72 characters.");
      return;
    }

    if (!/[A-Z]/.test(password)) {
      setError("Password must contain at least one uppercase letter.");
      return;
    }

    if (!/[a-z]/.test(password)) {
      setError("Password must contain at least one lowercase letter.");
      return;
    }

    if (!/[0-9]/.test(password)) {
      setError("Password must contain at least one number.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          password
        })
      });

      if (!response?.success) {
        throw new Error(
          response?.message || "Registration failed. Please try again."
        );
      }

      setRegistered(true);

    } catch (err) {
      setError(
        err.message || "Unable to create your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Registration Success Screen
  if (registered) {
    return (
      <div className="register-page">

        <Link to="/" className="register-brand">
          <Wallet size={30} />
          <span>
            VELoop<span className="register-brand-dot">.</span>
          </span>
        </Link>

        <div className="register-card register-success-card">

          <div className="register-success-icon">
            <CheckCircle size={42} />
          </div>

          <h1>Account Created!</h1>

          <p className="register-subtitle">
            Your VELoop account has been registered successfully.
            You can now sign in using your email and password.
          </p>

          <button
            type="button"
            className="register-submit"
            onClick={() => navigate("/login", { replace: true })}
          >
            Continue to Login
            <ArrowRight size={18} />
          </button>

          <Link to="/" className="register-back-home">
            Back to Welcome Page
          </Link>

        </div>

        <p className="register-copyright">
          © 2026 VELoop. Rewards & Payout System.
        </p>

      </div>
    );
  }

  return (
    <div className="register-page">

      {/* Brand */}
      <Link to="/" className="register-brand">
        <Wallet size={30} />

        <span>
          VELoop<span className="register-brand-dot">.</span>
        </span>
      </Link>

      {/* Registration Card */}
      <div className="register-card">

        <div className="register-icon">
          <User size={28} />
        </div>

        <h1>Create Account</h1>

        <p className="register-subtitle">
          Join VELoop and start managing your digital wallet.
        </p>

        <form onSubmit={handleRegister}>

          {/* Name */}
          <label htmlFor="register-name">
            Full Name
          </label>

          <div className="register-input">
            <User size={18} />

            <input
              id="register-name"
              type="text"
              placeholder="Enter your full name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={100}
              required
            />
          </div>

          {/* Email */}
          <label htmlFor="register-email">
            Email Address
          </label>

          <div className="register-input">
            <Mail size={18} />

            <input
              id="register-email"
              type="email"
              placeholder="Enter your email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={254}
              required
            />
          </div>

          {/* Password */}
          <label htmlFor="register-password">
            Password
          </label>

          <div className="register-input">
            <Lock size={18} />

            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
            />

            <button
              type="button"
              className="register-password-toggle"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          <p className="register-password-hint">
            Minimum 8 characters, including uppercase, lowercase and a number.
          </p>

          {/* Confirm Password */}
          <label htmlFor="confirm-password">
            Confirm Password
          </label>

          <div className="register-input">
            <Lock size={18} />

            <input
              id="confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              maxLength={72}
              required
            />

            <button
              type="button"
              className="register-password-toggle"
              onClick={() =>
                setShowConfirmPassword((previous) => !previous)
              }
              aria-label={
                showConfirmPassword ? "Hide password" : "Show password"
              }
            >
              {showConfirmPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          {/* Error */}
          {error && (
            <p className="register-error" role="alert">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="register-submit"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}

            {!loading && (
              <ArrowRight size={18} />
            )}
          </button>

        </form>

        {/* Login Link */}
        <div className="register-login">
          <p>
            Already have an account?{" "}
            <Link to="/login">
              Sign In
            </Link>
          </p>
        </div>

        <Link to="/" className="register-back-home">
          Back to Welcome Page
        </Link>

      </div>

      <p className="register-copyright">
        © 2026 VELoop. Rewards & Payout System.
      </p>

    </div>
  );
}

export default Register;
