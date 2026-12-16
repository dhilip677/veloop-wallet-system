
import { NavLink, useNavigate } from "react-router-dom";

function Sidebar() {
  const navigate = useNavigate();

  const user = (() => {
    try {
      const storedUser = sessionStorage.getItem("user");
      return storedUser ? JSON.parse(storedUser) : {};
    } catch {
      return {};
    }
  })();

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/welcome", { replace: true });
  };

  const navClass = ({ isActive }) =>
    `nav-link ${isActive ? "active" : ""}`;

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2 className="brand">
          VELoop<span>.</span>
        </h2>
      </div>

      <p className="menu-title">MAIN MENU</p>

      <nav className="sidebar-nav">
        <NavLink to="/welcome" className={navClass}>
          <span>⌂</span>
          Home
        </NavLink>

        <NavLink to="/dashboard" className={navClass}>
          <span>▦</span>
          Dashboard
        </NavLink>

        <NavLink to="/wallet" className={navClass}>
          <span>▣</span>
          My Wallet
        </NavLink>

        <NavLink to="/transactions" className={navClass}>
          <span>↔</span>
          Transactions
        </NavLink>

        <NavLink to="/rewards" className={navClass}>
          <span>✦</span>
          Rewards
        </NavLink>

        <NavLink to="/payouts" className={navClass}>
          <span>⇧</span>
          Payouts
        </NavLink>

        <NavLink to="/profile" className={navClass}>
          <span>♙</span>
          My Profile
        </NavLink>

        {isAdmin && (
          <>
            <div className="sidebar-section-divider">
              ADMINISTRATION
            </div>

            <NavLink to="/admin-wallets" className={navClass}>
              <span>◈</span>
              Wallet Management
            </NavLink>

            <NavLink to="/audit-logs" className={navClass}>
              <span>▤</span>
              Audit Logs
            </NavLink>
          </>
        )}

        <button
          type="button"
          className="nav-link logout-link"
          onClick={handleLogout}
        >
          <span>⇥</span>
          Logout
        </button>
      </nav>

      <div className="sidebar-bottom">
        <p>VELoop Wallet</p>
        <small>Rewards &amp; Payout System</small>
      </div>
    </aside>
  );
}

export default Sidebar;
