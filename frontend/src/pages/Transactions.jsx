
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import Sidebar from "../components/Sidebar";
import "../App.css";

function Transactions() {
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const fetchTransactions = async () => {
    if (!sessionStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/transactions");

      if (response.success) {
        const data = response.data;

        setTransactions(
          Array.isArray(data) ? data : data.transactions || []
        );
      } else {
        setError("Unable to load transactions.");
      }
    } catch (err) {
      setError(err.message || "Failed to load transactions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (transaction.description || "").toLowerCase().includes(searchText) ||
        (transaction.type || "").toLowerCase().includes(searchText) ||
        (transaction._id || "").toLowerCase().includes(searchText);

      const matchesType =
        typeFilter === "ALL" || transaction.type === typeFilter;

      const matchesStatus =
        statusFilter === "ALL" || transaction.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [transactions, search, typeFilter, statusFilter]);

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
        return "transaction-status-success";

      case "FAILED":
      case "REJECTED":
        return "transaction-status-danger";

      case "PENDING":
        return "transaction-status-pending";

      default:
        return "transaction-status-default";
    }
  };

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content transactions-page">
        <header className="topbar">
          <div>
            <h2>Transactions</h2>
            <p>View and manage your wallet transaction history.</p>
          </div>

          <button
            type="button"
            className="transaction-refresh-icon"
            onClick={fetchTransactions}
            disabled={loading}
            title="Refresh Transactions"
            aria-label="Refresh Transactions"
          >
            <span className={loading ? "refresh-spinning" : ""}>
              ↻
            </span>
          </button>
        </header>

        <section className="panel transaction-panel">
          <div className="panel-header">
            <h3>Transaction History</h3>

            <span>
              {filteredTransactions.length} of {transactions.length} Records
            </span>
          </div>

          <div className="transactions-toolbar">
            <input
              type="text"
              placeholder="Search description or transaction ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">All Types</option>
              <option value="CREDIT">Credit</option>
              <option value="DEBIT">Debit</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>

              {[
                ...new Set(
                  transactions.map((t) => t.status).filter(Boolean)
                ),
              ].map((status) => (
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
                setTypeFilter("ALL");
                setStatusFilter("ALL");
              }}
            >
              Clear Filters
            </button>
          </div>

          {loading ? (
            <p>Loading transactions...</p>
          ) : error ? (
            <div>
              <p style={{ color: "red" }}>{error}</p>

              <button type="button" onClick={fetchTransactions}>
                Retry
              </button>
            </div>
          ) : filteredTransactions.length > 0 ? (
            <div className="transaction-table-wrapper">
              <table className="transaction-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Transaction ID</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Currency</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTransactions.map((transaction) => (
                    <tr key={transaction._id}>
                      <td>
                        {transaction.description || transaction.type}
                      </td>

                      <td className="transaction-id">
                        {transaction._id}
                      </td>

                      <td>{transaction.type}</td>

                      <td
                        className={
                          transaction.type === "CREDIT"
                            ? "credit-amount"
                            : "debit-amount"
                        }
                      >
                        {transaction.type === "CREDIT" ? "+" : "-"}
                        {formatAmount(transaction.amount)}
                      </td>

                      <td>{transaction.currency || "INR"}</td>

                      <td>
                        <span className={getStatusClass(transaction.status)}>
                          {transaction.status || "UNKNOWN"}
                        </span>
                      </td>

                      <td>{formatDate(transaction.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <h3>No transactions found</h3>
              <p>Try changing your search or filter settings.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Transactions;
