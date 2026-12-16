
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import { apiRequest } from "../services/api";
import "../App.css";

const CURRENCIES = ["VE", "SVE", "GEM", "TOKEN", "SPIN"];

function AdminWallets() {
  const [wallets, setWallets] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [actionWallet, setActionWallet] = useState(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchWallets = async (page = 1) => {
    try {
      const response = await apiRequest(
        `/admin/wallets?page=${page}&limit=10`
      );

      setWallets(response.data.wallets || []);
      setPagination(response.data.pagination);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load wallets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadInitialWallets = async () => {
      try {
        const response = await apiRequest(
          "/admin/wallets?page=1&limit=10"
        );

        if (cancelled) return;

        setWallets(response.data.wallets || []);
        setPagination(response.data.pagination);
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load wallets");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadInitialWallets();

    return () => {
      cancelled = true;
    };
  }, []);

  const loadWallets = (page) => {
    setLoading(true);
    fetchWallets(page);
  };

  const activeCount = wallets.filter(
    (wallet) => !wallet.isFrozen
  ).length;

  const frozenCount = wallets.filter(
    (wallet) => wallet.isFrozen
  ).length;

  const handleWalletAction = async () => {
    if (!actionWallet) return;

    if (reason.trim().length < 5) {
      setError("Please enter a reason with at least 5 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const action = actionWallet.isFrozen ? "unfreeze" : "freeze";

      const response = await apiRequest(
        `/admin/wallets/${actionWallet.user._id}/${action}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            reason: reason.trim(),
          }),
        }
      );

      setSuccess(
        response.message || "Wallet status updated successfully."
      );

      setActionWallet(null);
      setReason("");

      loadWallets(pagination.page);
    } catch (err) {
      setError(err.message || "Wallet action failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content admin-wallet-page">
        <div className="admin-wallet-header">
          <div>
            <p className="admin-wallet-eyebrow">ADMINISTRATION</p>
            <h1>Wallet Management</h1>
            <p>Monitor user wallets and manage wallet access.</p>
          </div>

          <button
            className="wallet-refresh-btn"
            onClick={() => loadWallets(pagination.page)}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        {error && (
          <div className="wallet-alert wallet-alert-error">
            {error}
          </div>
        )}

        {success && (
          <div className="wallet-alert wallet-alert-success">
            {success}
          </div>
        )}

        <div className="wallet-admin-stats">
          <div className="wallet-admin-stat blue">
            <span>Total Wallets</span>
            <strong>{pagination.total}</strong>
            <small>Registered user wallets</small>
          </div>

          <div className="wallet-admin-stat green">
            <span>Active on this page</span>
            <strong>{activeCount}</strong>
            <small>Wallets currently active</small>
          </div>

          <div className="wallet-admin-stat orange">
            <span>Frozen on this page</span>
            <strong>{frozenCount}</strong>
            <small>Wallets currently frozen</small>
          </div>
        </div>

        <section className="wallet-admin-table-card">
          <div className="wallet-admin-table-heading">
            <div>
              <h2>All User Wallets</h2>
              <p>Review balances and manage wallet status.</p>
            </div>

            <span>{pagination.total} wallets</span>
          </div>

          {loading ? (
            <div className="wallet-admin-message">
              Loading wallets...
            </div>
          ) : wallets.length === 0 ? (
            <div className="wallet-admin-message">
              No wallets found.
            </div>
          ) : (
            <div className="wallet-admin-table-wrapper">
              <table className="wallet-admin-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>

                    {CURRENCIES.map((currency) => (
                      <th key={currency}>{currency}</th>
                    ))}

                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {wallets.map((wallet) => (
                    <tr key={wallet._id}>
                      <td>
                        <strong>
                          {wallet.user?.name || "Unknown"}
                        </strong>

                        <small className="wallet-user-role">
                          {wallet.user?.role || "USER"}
                        </small>
                      </td>

                      <td>{wallet.user?.email || "—"}</td>

                      {CURRENCIES.map((currency) => (
                        <td key={currency}>
                          {Number(
                            wallet.balances?.[currency] || 0
                          ).toLocaleString("en-IN")}
                        </td>
                      ))}

                      <td>
                        <span
                          className={`wallet-status ${
                            wallet.isFrozen ? "frozen" : "active"
                          }`}
                        >
                          {wallet.isFrozen ? "Frozen" : "Active"}
                        </span>
                      </td>

                      <td>
                        <button
                          className={`wallet-action-btn ${
                            wallet.isFrozen ? "unfreeze" : "freeze"
                          }`}
                          onClick={() => {
                            setError("");
                            setSuccess("");
                            setReason("");
                            setActionWallet(wallet);
                          }}
                        >
                          {wallet.isFrozen ? "Unfreeze" : "Freeze"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="wallet-admin-pagination">
            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <div>
              <button
                disabled={pagination.page <= 1 || loading}
                onClick={() => loadWallets(pagination.page - 1)}
              >
                Previous
              </button>

              <button
                disabled={
                  pagination.page >= pagination.totalPages || loading
                }
                onClick={() => loadWallets(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </section>

        {actionWallet && (
          <div className="wallet-modal-overlay">
            <div className="wallet-action-modal">
              <h2>
                {actionWallet.isFrozen
                  ? "Unfreeze Wallet"
                  : "Freeze Wallet"}
              </h2>

              <p>
                User:{" "}
                <strong>
                  {actionWallet.user?.name || "Unknown"}
                </strong>
              </p>

              <label htmlFor="wallet-reason">Reason</label>

              <textarea
                id="wallet-reason"
                rows="4"
                maxLength="500"
                placeholder="Enter reason (minimum 5 characters)"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />

              <div className="wallet-modal-actions">
                <button
                  className="wallet-cancel-btn"
                  onClick={() => {
                    setActionWallet(null);
                    setReason("");
                  }}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  className="wallet-confirm-btn"
                  onClick={handleWalletAction}
                  disabled={
                    submitting || reason.trim().length < 5
                  }
                >
                  {submitting
                    ? "Processing..."
                    : actionWallet.isFrozen
                      ? "Confirm Unfreeze"
                      : "Confirm Freeze"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminWallets;
