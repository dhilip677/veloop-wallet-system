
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

      if (response?.success) {
        const data = response.data;

        setTransactions(
          Array.isArray(data)
            ? data
            : Array.isArray(data?.transactions)
              ? data.transactions
              : []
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
    let cancelled = false;

    const loadInitialTransactions = async () => {
      if (!sessionStorage.getItem("token")) {
        navigate("/login");
        return;
      }

      try {
        const response = await apiRequest("/transactions");

        if (cancelled) return;

        if (response?.success) {
          const data = response.data;

          setTransactions(
            Array.isArray(data)
              ? data
              : Array.isArray(data?.transactions)
                ? data.transactions
                : []
          );
          setError("");
        } else {
          setError("Unable to load transactions.");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load transactions.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadInitialTransactions();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (transaction.description || "").toLowerCase().includes(searchText) ||
        (transaction.type || "").toLowerCase().includes(searchText) ||
        String(transaction._id || "").toLowerCase().includes(searchText);

      const matchesType =
        typeFilter === "ALL" ||
        transaction.type === typeFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        transaction.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [transactions, search, typeFilter, statusFilter]);

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleString("en-IN", {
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
        return "vl-status vl-status-success";

      case "FAILED":
      case "REJECTED":
        return "vl-status vl-status-danger";

      case "PENDING":
        return "vl-status vl-status-warning";

      default:
        return "vl-status vl-status-neutral";
    }
  };

  const transactionStatuses = [
    ...new Set(
      transactions
        .map((transaction) => transaction.status)
        .filter(Boolean)
    ),
  ];

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content transactions-page">
        <header className="topbar">
          <div>
            <h1>Transactions</h1>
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
            <h2>Transaction History</h2>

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
              aria-label="Search transactions"
            />

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by transaction type"
            >
              <option value="ALL">All Types</option>
              <option value="CREDIT">Credit</option>
              <option value="DEBIT">Debit</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by transaction status"
            >
              <option value="ALL">All Statuses</option>

              {transactionStatuses.map((status) => (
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
            <div className="vl-alert vl-alert-error" role="alert">
              <strong>Transaction Error:</strong>
              <span>{error}</span>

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
                  {filteredTransactions.map((transaction) => {
                    const isCredit =
                      (transaction.type || "").toUpperCase() === "CREDIT";

                    return (
                      <tr key={transaction._id}>
                        <td>
                          {transaction.description ||
                            transaction.type ||
                            "Transaction"}
                        </td>

                        <td className="transaction-id">
                          {transaction._id}
                        </td>

                        <td>{transaction.type || "N/A"}</td>

                        <td
                          className={
                            isCredit
                              ? "credit-amount"
                              : "debit-amount"
                          }
                        >
                          {isCredit ? "+" : "-"}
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <h3>No transactions found</h3>
              <p>
                Try changing your search or filter settings.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Transactions;
