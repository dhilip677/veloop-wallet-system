
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

function Sidebar() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(true);

  let user = {};

  try {
    user = JSON.parse(sessionStorage.getItem("user")) || {};
  } catch {
    user = {};
  }

  const isAdmin = user.role === "ADMIN";

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const navClass = ({ isActive }) =>
    `nav-link ${isActive ? "active" : ""}`;

  return (
    <aside className="sidebar">
      <h2 className="brand">
        VELoop<span>.</span>
      </h2>

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMenuOpen((previous) => !previous)}
        aria-expanded={menuOpen}
      >
        <span>MENU</span>
        <span>{menuOpen ? "⌃" : "⌄"}</span>
      </button>

      {menuOpen && (
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={navClass}>
            ▦ Dashboard
          </NavLink>

          <NavLink to="/wallet" className={navClass}>
            ▣ My Wallet
          </NavLink>

          <NavLink to="/transactions" className={navClass}>
            ↔ Transactions
          </NavLink>

          <NavLink to="/rewards" className={navClass}>
            ✦ Rewards
          </NavLink>

          <NavLink to="/payouts" className={navClass}>
            ⇧ Payouts
          </NavLink>

          {isAdmin && (
            <NavLink to="/admin-wallets" className={navClass}>
              ◈ Wallet Management
            </NavLink>
          )}
           {isAdmin && <NavLink to="/audit-logs" className={navClass}>▤ Audit Logs</NavLink>}

          <NavLink to="/profile" className={navClass}>
            ♙ My Profile
          </NavLink>
          <button
            type="button"
            className="nav-link logout-link"
            onClick={handleLogout}
          >
            ⇥ Logout
          </button>
        </nav>
      )}

      <div className="sidebar-bottom">
        <p>VELoop Wallet</p>
        <small>Rewards & Payout System</small>
      </div>
    </aside>
  );
}

export default Sidebar;
