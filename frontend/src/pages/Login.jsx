
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Wallet,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight
} from 'lucide-react'

import { apiRequest } from '../services/api'
import './Login.css'

function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()

    setError('')
    setLoading(true)

    try {
      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password
        })
      })

      if (!response.success || !response.data?.token) {
        throw new Error(response.message || 'Login failed')
      }

      // Store authentication details for this browser session
      sessionStorage.setItem('token', response.data.token)
      sessionStorage.setItem(
        'user',
        JSON.stringify(response.data.user)
      )

      // Navigate to dashboard after successful login
      navigate('/dashboard')

    } catch (err) {
      setError(err.message || 'Unable to login. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">

      <div className="login-brand">
        <Wallet size={30} />
        <span>
          VELoop<span className="brand-dot">.</span>
        </span>
      </div>

      <div className="login-card">

        <div className="login-icon">
          <Wallet size={28} />
        </div>

        <h1>Welcome back</h1>

        <p className="login-subtitle">
          Sign in to manage your rewards and wallet.
        </p>

        <form onSubmit={handleLogin}>

          <label htmlFor="email">Email Address</label>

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

          <label htmlFor="password">Password</label>

          <div className="login-input">
            <Lock size={18} />

            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword
                ? <EyeOff size={18} />
                : <Eye size={18} />
              }
            </button>
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <div className="login-options">

            <label className="remember-option">
              <input type="checkbox" />
              Remember me
            </label>

            <Link to="/forgot-password">
              Forgot password?
            </Link>

          </div>

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
            {!loading && <ArrowRight size={18} />}
          </button>

        </form>

        <div className="login-footer">
          Don't have an account?
          <Link to="/register"> Create account</Link>
        </div>

      </div>

      <p className="login-copyright">
        © 2026 VELoop. Rewards & Payout System.
      </p>

    </div>
  )
}

export default Login
