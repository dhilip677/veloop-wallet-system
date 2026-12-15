
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import { apiRequest } from "../services/api";
import "./../App.css";

function AuditLogs() {
  const [logs, setLogs] = useState([]);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    pageSize: 20,
    totalLogs: 0,
    totalPages: 1,
  });

  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchAuditLogs = async (page = 1) => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });

      if (entityType) {
        params.append("entityType", entityType);
      }

      if (action) {
        params.append("action", action);
      }

      const response = await apiRequest(
        `/audit-logs?${params.toString()}`
      );

      setLogs(response.data.logs || []);
      setPagination(response.data.pagination);
    } catch (err) {
      setError(err.message || "Unable to load audit logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs(1);
  }, [entityType, action]);

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getActionClass = (value) => {
    if (value.includes("UNFROZEN")) {
      return "audit-status-success";
    }

    if (
      value.includes("FROZEN") ||
      value.includes("REJECTED")
    ) {
      return "audit-status-danger";
    }

    return "audit-status-info";
  };

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content">
        <div className="audit-page">

          {/* Page Header */}
          <div className="audit-header">
            <div>
              <span className="audit-eyebrow">
                ADMINISTRATION
              </span>

              <h1>Audit Logs</h1>

              <p>
                Monitor administrative activities and system events.
              </p>
            </div>

            <button
              className="audit-refresh"
              onClick={() =>
                fetchAuditLogs(pagination.currentPage)
              }
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          {/* Summary Cards */}
          <div className="audit-summary">

            <div className="audit-summary-card">
              <span>Total Audit Logs</span>

              <strong>
                {pagination.totalLogs}
              </strong>

              <small>
                Recorded system activities
              </small>
            </div>

            <div className="audit-summary-card">
              <span>Current Page</span>

              <strong>
                {pagination.currentPage}
              </strong>

              <small>
                Page {pagination.currentPage} of{" "}
                {pagination.totalPages}
              </small>
            </div>

          </div>

          {/* Activity History */}
          <div className="audit-content">

            <div className="audit-section-header">
              <div>
                <h2>Activity History</h2>

                <p>
                  Review user and administrator activities.
                </p>
              </div>
            </div>

            {/* Filters */}
            <div className="audit-filters">

              <div>
                <label>Entity Type</label>

                <select
                  value={entityType}
                  onChange={(e) =>
                    setEntityType(e.target.value)
                  }
                >
                  <option value="">All Entity Types</option>
                  <option value="USER">User</option>
                  <option value="WALLET">Wallet</option>
                  <option value="TRANSACTION">Transaction</option>
                  <option value="PAYOUT">Payout</option>
                  <option value="SYSTEM">System</option>
                </select>
              </div>

              <div>
                <label>Action</label>

                <select
                  value={action}
                  onChange={(e) =>
                    setAction(e.target.value)
                  }
                >
                  <option value="">All Actions</option>
                  <option value="WALLET_FROZEN">
                    Wallet Frozen
                  </option>
                  <option value="WALLET_UNFROZEN">
                    Wallet Unfrozen
                  </option>
                  <option value="PAYOUT_CREATED">
                    Payout Created
                  </option>
                  <option value="PAYOUT_STATUS_UPDATED">
                    Payout Status Updated
                  </option>
                  <option value="REWARD_CREDIT">
                    Reward Credit
                  </option>
                </select>
              </div>

            </div>

            {/* Error Message */}
            {error && (
              <div className="audit-error">
                {error}
              </div>
            )}

            {/* Audit Logs Table */}
            {loading ? (
              <div className="audit-empty">
                Loading audit logs...
              </div>
            ) : logs.length === 0 ? (
              <div className="audit-empty">
                No audit logs found.
              </div>
            ) : (
              <div className="audit-table-wrapper">

                <table className="audit-table">

                  <thead>
                    <tr>
                      <th>Date & Time</th>
                      <th>Administrator / User</th>
                      <th>Action</th>
                      <th>Entity</th>
                      <th>Description / Reason</th>
                    </tr>
                  </thead>

                  <tbody>
                    {logs.map((log) => (
                      <tr key={log._id}>

                        <td>
                          {formatDate(log.createdAt)}
                        </td>

                        <td>
                          <strong>
                            {log.actor?.name || "System"}
                          </strong>

                          <small>
                            {log.actor?.email || "No email"}
                          </small>
                        </td>

                        <td>
                          <span
                            className={`audit-status ${getActionClass(
                              log.action
                            )}`}
                          >
                            {log.action.replaceAll("_", " ")}
                          </span>
                        </td>

                        <td>
                          {log.entityType}
                        </td>

                        <td>
                          {log.description || "No description"}
                        </td>

                      </tr>
                    ))}
                  </tbody>

                </table>

              </div>
            )}

            {/* Pagination */}
            <div className="audit-pagination">

              <span>
                Page {pagination.currentPage} of{" "}
                {pagination.totalPages}
              </span>

              <div>

                <button
                  disabled={
                    loading ||
                    pagination.currentPage <= 1
                  }
                  onClick={() =>
                    fetchAuditLogs(
                      pagination.currentPage - 1
                    )
                  }
                >
                  Previous
                </button>

                <button
                  disabled={
                    loading ||
                    pagination.currentPage >=
                      pagination.totalPages
                  }
                  onClick={() =>
                    fetchAuditLogs(
                      pagination.currentPage + 1
                    )
                  }
                >
                  Next
                </button>

              </div>

            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

export default AuditLogs;
