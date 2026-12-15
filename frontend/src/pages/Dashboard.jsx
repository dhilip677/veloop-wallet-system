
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

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        navigate("/login");
        return;
      }

      const endpoint = isAdmin
        ? "/admin/dashboard"
        : "/wallet/summary";

      const response = await apiRequest(endpoint);

      setDashboardData(
        isAdmin ? response.data.statistics : response.data
      );

      if (isAdmin) {
        try {
          const activityResponse = await apiRequest(
            "/audit-logs?page=1&limit=5"
          );

          setRecentActivities(
            activityResponse.data.logs || []
          );
        } catch (activityError) {
          console.error(
            "Unable to load recent activities:",
            activityError
          );
        }
      }
    } catch (err) {
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const formatNumber = (value) =>
    Number(value || 0).toLocaleString("en-IN");

  const getActivityClass = (action) => {
    if (action.includes("UNFROZEN")) {
      return "audit-status-success";
    }

    if (
      action.includes("FROZEN") ||
      action.includes("REJECTED")
    ) {
      return "audit-status-danger";
    }

    return "audit-status-info";
  };

  if (loading) {
    return (
      <div className="app-container">
        <Sidebar />

        <main className="main-content">
          <h2>Loading Dashboard...</h2>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-container">
        <Sidebar />

        <main className="main-content">
          <h2>Dashboard</h2>
          <p>{error}</p>

          <button onClick={fetchDashboard}>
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
            {/* Admin Platform Overview */}
            <h2>Platform Overview</h2>

            <div className="stats-grid">

              <div className="stat-card">
                <h3>Total Users</h3>
                <h2 className="dashboard-stat-blue">
                  {formatNumber(dashboardData?.users?.total)}
                </h2>
                <p>
                  Active: {formatNumber(dashboardData?.users?.active)}
                </p>
              </div>

              <div className="stat-card">
                <h3>Total Wallets</h3>
                <h2 className="dashboard-stat-green">
                  {formatNumber(dashboardData?.wallets?.total)}
                </h2>
                <p>
                  Active: {formatNumber(dashboardData?.wallets?.active)}
                </p>
              </div>

              <div className="stat-card">
                <h3>Frozen Wallets</h3>
                <h2 className="dashboard-stat-red">
                  {formatNumber(dashboardData?.wallets?.frozen)}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Total Transactions</h3>
                <h2 className="dashboard-stat-orange">
                  {formatNumber(dashboardData?.transactions?.total)}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Total Payouts</h3>
                <h2 className="dashboard-stat-purple">
                  {formatNumber(dashboardData?.payouts?.total)}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Pending Payouts</h3>
                <h2 className="dashboard-stat-cyan">
                  {formatNumber(dashboardData?.payouts?.pending)}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Completed Payouts</h3>
                <h2 className="dashboard-stat-green">
                  {formatNumber(dashboardData?.payouts?.completed)}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Rejected Payouts</h3>
                <h2 className="dashboard-stat-rose">
                  {formatNumber(dashboardData?.payouts?.rejected)}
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
                          {activity.action.replaceAll("_", " ")}
                        </strong>

                        <p>
                          {activity.actor?.name || "System"} ·{" "}
                          {new Date(
                            activity.createdAt
                          ).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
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
                        {activity.entityType}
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
                  <div
                    className="balance-item"
                    key={currency}
                  >
                    <span>{currency}</span>

                    <strong>
                      {formatNumber(amount)}
                    </strong>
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

            <div className="stats-grid">

              <div className="stat-card">
                <h3>VE Balance</h3>

                <h2>
                  {formatNumber(
                    dashboardData?.wallet?.balances?.VE
                  )}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Total Transactions</h3>

                <h2>
                  {formatNumber(
                    dashboardData?.summary?.totalTransactions
                  )}
                </h2>
              </div>

              <div className="stat-card">
                <h3>Wallet Status</h3>

                <h2>
                  {dashboardData?.wallet?.isFrozen
                    ? "Frozen"
                    : "Active"}
                </h2>
              </div>

            </div>

            <div className="content-grid">

              <section className="panel">
                <h2>Wallet Balances</h2>

                {Object.entries(
                  dashboardData?.wallet?.balances || {}
                ).map(([currency, amount]) => (
                  <div
                    className="balance-item"
                    key={currency}
                  >
                    <span>{currency}</span>

                    <strong>
                      {formatNumber(amount)}
                    </strong>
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
