import { Link } from "react-router-dom";
import "../App.css";
import "./Welcome.css";

function Welcome() {
  const navigationItems = [
    { label: "Dashboard", path: "/dashboard" },
    { label: "Wallet", path: "/wallet" },
    { label: "Transactions", path: "/transactions" },
    { label: "Rewards", path: "/rewards" },
    { label: "Payouts", path: "/payouts" },
  ];

  return (
    <div className="welcome-page">
      <header className="welcome-header">
        <Link to="/" className="welcome-logo">
          VE<span>LOOP</span>
          <small>WALLET</small>
        </Link>

        <nav className="welcome-navigation">
          {navigationItems.map((item) => (
            <Link key={item.path} to={item.path}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="welcome-header-actions">
          <Link to="/login" className="welcome-login-btn">
            Login
          </Link>

          <Link to="/register" className="welcome-signup-btn">
            Sign Up
          </Link>
        </div>
      </header>

      <main className="welcome-main">
        <section className="welcome-content">
          <span className="welcome-eyebrow">
            YOUR MONEY. YOUR CONTROL.
          </span>

          <h1>
            Welcome to
            <span> VELoop Wallet</span>
          </h1>

          <p>
            Manage your wallet, track transactions, earn rewards
            and handle payouts through one simple and secure platform.
          </p>

          <div className="welcome-main-actions">
            <Link to="/login" className="welcome-primary-btn">
              Login to Your Account
            </Link>

            <Link to="/register" className="welcome-secondary-btn">
              Create New Account
            </Link>
          </div>

          <div className="welcome-features">
            <div>
              <span>01</span>
              <strong>Wallet</strong>
              <p>View your wallet balance.</p>
            </div>

            <div>
              <span>02</span>
              <strong>Transactions</strong>
              <p>Track your transactions.</p>
            </div>

            <div>
              <span>03</span>
              <strong>Rewards</strong>
              <p>Explore your rewards.</p>
            </div>
          </div>
        </section>

        <section className="welcome-visual">
          <div className="welcome-wallet-card">
            <div className="welcome-wallet-top">
              <span>VELOOP WALLET</span>
              <span className="welcome-wallet-symbol">V</span>
            </div>

            <div className="welcome-wallet-label">
              DIGITAL WALLET
            </div>

            <h2>Smart. Simple. Secure.</h2>

            <div className="welcome-wallet-footer">
              <span>YOUR FINANCIAL SPACE</span>
              <span>VELOOP</span>
            </div>
          </div>

          <div className="welcome-visual-caption">
            One platform for your wallet activities.
          </div>
        </section>
      </main>

      <footer className="welcome-footer">
        <p>© {new Date().getFullYear()} VELoop Wallet. All rights reserved.</p>
        <span>Manage your wallet with confidence.</span>
      </footer>
    </div>
  );
}

export default Welcome;