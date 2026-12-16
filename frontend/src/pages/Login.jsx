
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  Wallet,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";

import { apiRequest } from "../services/api";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Redirect if already logged in
  useEffect(() => {
    const token = sessionStorage.getItem("token");

    if (token) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  // Login Handler
  const handleLogin = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: trimmedEmail,
          password: password
        })
      });

      const token = response?.data?.token;
      const user = response?.data?.user;

      if (!response?.success || !token || !user) {
        throw new Error(
          response?.message || "Invalid login response."
        );
      }

      // Store authentication details
      sessionStorage.setItem("token", token);
      sessionStorage.setItem("user", JSON.stringify(user));

      // Redirect to requested page or dashboard
      const redirectPath = location.state?.from?.pathname;

      navigate(redirectPath || "/dashboard", {
        replace: true
      });

    } catch (err) {
      setError(
        err.message || "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      {/* Brand */}
      <Link to="/" className="login-brand">
        <Wallet size={30} />

        <span>
          VELoop<span className="brand-dot">.</span>
        </span>
      </Link>

      {/* Login Card */}
      <div className="login-card">

        <div className="login-icon">
          <Wallet size={28} />
        </div>

        <h1>Welcome Back</h1>

        <p className="login-subtitle">
          Sign in to manage your wallet, transactions and rewards.
        </p>

        <form onSubmit={handleLogin}>

          {/* Email */}
          <label htmlFor="email">
            Email Address
          </label>

          <div className="login-input">
            <Mail size={18} />

            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* Password */}
          <label htmlFor="password">
            Password
          </label>

          <div className="login-input">
            <Lock size={18} />

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {/* Show / Hide Password */}
            <button
              type="button"
              className="password-toggle"
              onClick={() => {
                setShowPassword((previous) => !previous);
              }}
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <div className="login-options">
            <span className="remember-option">
              Session-only login
            </span>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign In"}

            {!loading && (
              <ArrowRight size={18} />
            )}
          </button>

        </form>

        {/* Registration Link */}
        <div className="login-signup">
          <p>
            Don't have an account?{" "}
            <Link to="/register">
              Sign Up
            </Link>
          </p>
        </div>

        {/* Welcome Page Link */}
        <Link to="/" className="login-back-home">
          Back to Welcome Page
        </Link>

      </div>

      {/* Footer */}
      <p className="login-copyright">
        © 2026 VELoop. Rewards & Payout System.
      </p>

    </div>
  );
}

export default Login;
