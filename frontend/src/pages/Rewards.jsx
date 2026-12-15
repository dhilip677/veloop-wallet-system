
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { apiRequest } from "../services/api";
import "../App.css";

function Rewards() {
  const navigate = useNavigate();

  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const fetchRewards = async () => {
    if (!sessionStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/rewards/my");

      setRewards(response.data?.rewards || []);
    } catch (err) {
      setError(err.message || "Failed to load rewards");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRewards();
  }, []);

  const filteredRewards = useMemo(() => {
    return rewards.filter((reward) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (reward.description || "").toLowerCase().includes(searchText) ||
        (reward.type || "").toLowerCase().includes(searchText) ||
        (reward._id || "").toLowerCase().includes(searchText);

      const matchesCurrency =
        currencyFilter === "ALL" ||
        reward.currency === currencyFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        reward.status === statusFilter;

      return matchesSearch && matchesCurrency && matchesStatus;
    });
  }, [rewards, search, currencyFilter, statusFilter]);

  const currencyTotals = filteredRewards.reduce((totals, reward) => {
    const currency = reward.currency || "INR";

    totals[currency] =
      (totals[currency] || 0) + Number(reward.amount || 0);

    return totals;
  }, {});

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const formatAmount = (amount) =>
    Number(amount || 0).toLocaleString("en-IN");

  const getStatusClass = (status) => {
    switch ((status || "").toUpperCase()) {
      case "COMPLETED":
      case "SUCCESS":
      case "CREDITED":
        return "reward-status-success";

      case "FAILED":
      case "REJECTED":
        return "reward-status-danger";

      case "PENDING":
        return "reward-status-pending";

      default:
        return "reward-status-default";
    }
  };

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content rewards-page">
        <div className="rewards-header">
          <div>
            <h1>My Rewards</h1>
            <p>Track your rewards and earnings.</p>
          </div>

          <div className="rewards-header-actions">
            <button
              type="button"
              className="transaction-refresh-icon"
              onClick={fetchRewards}
              disabled={loading}
              title="Refresh Rewards"
              aria-label="Refresh Rewards"
            >
              <span className={loading ? "refresh-spinning" : ""}>
                ↻
              </span>
            </button>

            <div className="rewards-icon">✦</div>
          </div>
        </div>

        <div className="rewards-summary-grid">
          <div className="rewards-summary-card">
            <span className="summary-label">Total Rewards</span>
            <h2>{filteredRewards.length}</h2>
            <p>Reward transactions received</p>
          </div>

          {Object.entries(currencyTotals).map(([currency, amount]) => (
            <div className="rewards-summary-card" key={currency}>
              <span className="summary-label">{currency} Earned</span>
              <h2>{formatAmount(amount)}</h2>
              <p>Total credited rewards</p>
            </div>
          ))}
        </div>

        <div className="rewards-history-card">
          <div className="rewards-card-header">
            <div>
              <h2>Reward History</h2>
              <p>Your reward transactions</p>
            </div>

            <span className="reward-count">
              {filteredRewards.length} of {rewards.length} Records
            </span>
          </div>

          <div className="transactions-toolbar">
            <input
              type="text"
              placeholder="Search description or reward ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={currencyFilter}
              onChange={(e) => setCurrencyFilter(e.target.value)}
            >
              <option value="ALL">All Currencies</option>

              {[...new Set(
                rewards.map((reward) => reward.currency).filter(Boolean)
              )].map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>

              {[...new Set(
                rewards.map((reward) => reward.status).filter(Boolean)
              )].map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="transaction-clear-btn"
              onClick={() => {
                setSearch("");
                setCurrencyFilter("ALL");
                setStatusFilter("ALL");
              }}
            >
              Clear Filters
            </button>
          </div>

          {loading && (
            <p className="rewards-message">Loading rewards...</p>
          )}

          {error && (
            <div>
              <p className="rewards-error">{error}</p>
              <button type="button" onClick={fetchRewards}>
                Retry
              </button>
            </div>
          )}

          {!loading && !error && filteredRewards.length === 0 && (
            <div className="rewards-empty">
              <span>✦</span>
              <h3>No Rewards Found</h3>
              <p>Try changing your search or filter settings.</p>
            </div>
          )}

          {!loading && !error && filteredRewards.length > 0 && (
            <div className="table-responsive rewards-table-wrapper">
              <table className="transactions-table rewards-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Reward ID</th>
                    <th>Currency</th>
                    <th>Amount</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRewards.map((reward) => (
                    <tr key={reward._id}>
                      <td className="reward-description">
                        {reward.description || "Reward"}
                      </td>

                      <td className="transaction-id">
                        {reward._id}
                      </td>

                      <td>
                        <span className="currency-badge">
                          {reward.currency || "INR"}
                        </span>
                      </td>

                      <td className="reward-amount">
                        +{formatAmount(reward.amount)}
                      </td>

                      <td>{reward.type || "REWARD"}</td>

                      <td>
                        <span className={getStatusClass(reward.status)}>
                          {reward.status || "UNKNOWN"}
                        </span>
                      </td>

                      <td>{formatDate(reward.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Rewards;
