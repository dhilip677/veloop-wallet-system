
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { apiRequest } from "../services/api";
import "./../App.css";

function Dashboard() {
  const navigate = useNavigate();

  const [user] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  });

  const [dashboardData, setDashboardData] = useState(null);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      const token = sessionStorage.getItem("token");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const endpoint = isAdmin
          ? "/admin/dashboard"
          : "/wallet/summary";

        const response = await apiRequest(endpoint);

        const data = isAdmin
          ? response?.data?.statistics
          : response?.data;

        if (!data) {
          throw new Error("Invalid dashboard response.");
        }

        if (cancelled) return;

        setDashboardData(data);
        setError("");

        if (isAdmin) {
          try {
            const activityResponse = await apiRequest(
              "/audit-logs?page=1&limit=5"
            );

            if (!cancelled) {
              setRecentActivities(
                activityResponse?.data?.logs || []
              );
            }
          } catch (activityError) {
            console.error(
              "Unable to load recent activities:",
              activityError
            );

            if (!cancelled) {
              setRecentActivities([]);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load dashboard.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [isAdmin, navigate, reloadCount]);

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setReloadCount((previous) => previous + 1);
  };

  const formatNumber = (value) =>
    Number(value || 0).toLocaleString("en-IN");

  const getActivityClass = (action = "") => {
    const normalizedAction = String(action).toUpperCase();

    if (normalizedAction.includes("UNFROZEN")) {
      return "audit-status-success";
    }

    if (
      normalizedAction.includes("FROZEN") ||
      normalizedAction.includes("REJECTED")
    ) {
      return "audit-status-danger";
    }

    return "audit-status-info";
  };

  const frozenWallets = Number(
    dashboardData?.wallets?.frozen || 0
  );

  const rejectedPayouts = Number(
    dashboardData?.payouts?.rejected || 0
  );

  const pendingPayouts = Number(
    dashboardData?.payouts?.pending || 0
  );

  if (loading) {
    return (
      <div className="app-container">
        <Sidebar />

        <main className="main-content">
          <h2>Loading Dashboard...</h2>
          <p>Please wait while your dashboard loads.</p>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-container">
        <Sidebar />

        <main className="main-content">
          <div className="topbar">
            <div>
              <h1>Dashboard</h1>
              <p>Unable to retrieve dashboard information.</p>
            </div>
          </div>

          <div className="vl-alert vl-alert-error" role="alert">
            <strong>Dashboard Error:</strong>
            <span>{error}</span>
          </div>

          <button onClick={handleRetry}>
            Retry
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content">
        {/* Dashboard Header */}
        <div className="topbar">
          <div>
            <h1>
              {isAdmin ? "Admin Dashboard" : "Dashboard"}
            </h1>

            <p>
              Welcome, {user?.name || "User"}!
              {isAdmin ? " Manage your VELoop platform." : ""}
            </p>
          </div>
        </div>

        {isAdmin ? (
          <>
            {/* Critical Platform Alerts */}
            {frozenWallets > 0 && (
              <div
                className="vl-alert vl-alert-critical"
                role="alert"
              >
                <strong>Critical Alert:</strong>
                <span>
                  {formatNumber(frozenWallets)} wallet(s) are currently frozen.
                  Please review wallet activity.
                </span>
              </div>
            )}

            {rejectedPayouts > 0 && (
              <div
                className="vl-alert vl-alert-error"
                role="status"
              >
                <strong>Rejected Payouts:</strong>
                <span>
                  {formatNumber(rejectedPayouts)} payout(s) have been rejected.
                </span>
              </div>
            )}

            {pendingPayouts > 0 && (
              <div
                className="vl-alert vl-alert-warning"
                role="status"
              >
                <strong>Pending Payouts:</strong>
                <span>
                  {formatNumber(pendingPayouts)} payout(s) are waiting for processing.
                </span>
              </div>
            )}

            {/* Admin Platform Overview */}
            <h2>Platform Overview</h2>

            <div className="stats-grid">
              <div className="stat-card">
                <h3>Total Users</h3>
                <h2 className="vl-stat-value">
                  {formatNumber(dashboardData?.users?.total)}
                </h2>
                <p>
                  Active: {formatNumber(dashboardData?.users?.active)}
                </p>
              </div>

              <div className="stat-card">
                <h3>Total Wallets</h3>
                <h2 className="vl-stat-value vl-stat-success">
                  {formatNumber(dashboardData?.wallets?.total)}
                </h2>
                <p>
                  Active: {formatNumber(dashboardData?.wallets?.active)}
                </p>
              </div>

              <div className={`stat-card ${frozenWallets > 0 ? "vl-card-critical" : ""}`}>
                <h3>Frozen Wallets</h3>
                <h2 className="vl-stat-value vl-stat-danger">
                  {formatNumber(frozenWallets)}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Total Transactions</h3>
                <h2 className="vl-stat-value">
                  {formatNumber(dashboardData?.transactions?.total)}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Total Payouts</h3>
                <h2 className="vl-stat-value">
                  {formatNumber(dashboardData?.payouts?.total)}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Pending Payouts</h3>
                <h2 className="vl-stat-value vl-stat-warning">
                  {formatNumber(pendingPayouts)}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Completed Payouts</h3>
                <h2 className="vl-stat-value vl-stat-success">
                  {formatNumber(dashboardData?.payouts?.completed)}
                </h2>
              </div>

              <div className={`stat-card ${rejectedPayouts > 0 ? "vl-card-critical" : ""}`}>
                <h3>Rejected Payouts</h3>
                <h2 className="vl-stat-value vl-stat-danger">
                  {formatNumber(rejectedPayouts)}
                </h2>
              </div>
            </div>

            {/* Recent Activities */}
            <section className="panel recent-activities">
              <h2>Recent Activities</h2>

              <p>
                Latest 5 user and administrator activities.
              </p>

              {recentActivities.length > 0 ? (
                <div className="transaction-list">
                  {recentActivities.map((activity) => (
                    <div
                      className="transaction-item"
                      key={activity._id}
                    >
                      <div>
                        <strong>
                          {String(activity.action || "Activity").replaceAll("_", " ")}
                        </strong>

                        <p>
                          {activity.actor?.name || "System"} ·{" "}
                          {activity.createdAt
                            ? new Date(activity.createdAt).toLocaleString("en-IN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })
                            : "Date unavailable"}
                        </p>

                        <p>
                          {activity.description || "No description"}
                        </p>
                      </div>

                      <span
                        className={`audit-status ${getActivityClass(
                          activity.action
                        )}`}
                      >
                        {activity.entityType || "Activity"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No recent activities found.</p>
              )}
            </section>

            {/* Platform Balances and User Statistics */}
            <div className="content-grid">
              <section className="panel">
                <h2>Platform Wallet Balances</h2>

                {Object.entries(
                  dashboardData?.wallets?.balances || {}
                ).map(([currency, amount]) => (
                  <div className="balance-item" key={currency}>
                    <span>{currency}</span>
                    <strong>{formatNumber(amount)}</strong>
                  </div>
                ))}
              </section>

              <section className="panel">
                <h2>User Statistics</h2>

                <div className="balance-item">
                  <span>Active Users</span>
                  <strong>
                    {formatNumber(dashboardData?.users?.active)}
                  </strong>
                </div>

                <div className="balance-item">
                  <span>Inactive Users</span>
                  <strong>
                    {formatNumber(dashboardData?.users?.inactive)}
                  </strong>
                </div>
              </section>
            </div>
          </>
        ) : (
          <>
            {/* User Dashboard */}
            <h2>Welcome to VELoop Wallet</h2>

            {dashboardData?.wallet?.isFrozen && (
              <div
                className="vl-alert vl-alert-critical"
                role="alert"
              >
                <strong>Wallet Restricted:</strong>
                <span>
                  Your wallet is currently frozen. Please contact the administrator for assistance.
                </span>
              </div>
            )}

            <div className="stats-grid">
              <div className="stat-card">
                <h3>VE Balance</h3>
                <h2 className="vl-stat-value">
                  {formatNumber(
                    dashboardData?.wallet?.balances?.VE
                  )}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Total Transactions</h3>
                <h2 className="vl-stat-value">
                  {formatNumber(
                    dashboardData?.summary?.totalTransactions
                  )}
                </h2>
              </div>

              <div
                className={`stat-card ${
                  dashboardData?.wallet?.isFrozen
                    ? "vl-card-critical"
                    : ""
                }`}
              >
                <h3>Wallet Status</h3>

                <span
                  className={`vl-status ${
                    dashboardData?.wallet?.isFrozen
                      ? "vl-status-danger"
                      : "vl-status-success"
                  }`}
                >
                  {dashboardData?.wallet?.isFrozen
                    ? "Frozen"
                    : "Active"}
                </span>
              </div>
            </div>

            <div className="content-grid">
              <section className="panel">
                <h2>Wallet Balances</h2>

                {Object.entries(
                  dashboardData?.wallet?.balances || {}
                ).map(([currency, amount]) => (
                  <div className="balance-item" key={currency}>
                    <span>{currency}</span>
                    <strong>{formatNumber(amount)}</strong>
                  </div>
                ))}
              </section>

              <section className="panel">
                <h2>Recent Transactions</h2>

                {dashboardData?.recentTransactions?.length > 0 ? (
                  <div className="transaction-list">
                    {dashboardData.recentTransactions.map(
                      (transaction) => (
                        <div
                          className="transaction-item"
                          key={transaction._id}
                        >
                          <div>
                            <strong>
                              {transaction.description ||
                                transaction.type ||
                                "Transaction"}
                            </strong>

                            <p>{transaction.currency}</p>
                          </div>

                          <strong>
                            {formatNumber(transaction.amount)}
                          </strong>
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <p>No recent transactions found.</p>
                )}
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default Dashboard;
