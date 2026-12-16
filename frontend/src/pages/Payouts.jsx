
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { apiRequest } from "../services/api";
import "../App.css";

const CURRENCIES = ["VE", "SVE", "GEM", "TOKEN", "SPIN"];

const PAYMENT_METHODS = [
  { value: "UPI", label: "UPI" },
  { value: "PAYPAL", label: "PayPal" },
  { value: "AMAZON_GIFT_CARD", label: "Amazon Gift Card" },
  { value: "GOOGLE_PLAY_GIFT_CARD", label: "Google Play Gift Card" },
];

const INITIAL_FORM = {
  currency: "VE",
  amount: "",
  paymentMethod: "UPI",
  upiId: "",
  email: "",
  idempotencyKey: "",
};

function Payouts() {
  const navigate = useNavigate();

  const [payouts, setPayouts] = useState([]);
  const [wallet, setWallet] = useState(null);

  const [loading, setLoading] = useState(true);
  const [walletLoading, setWalletLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [walletError, setWalletError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState(INITIAL_FORM);

  const [search, setSearch] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const fetchPayouts = useCallback(async () => {
    if (!sessionStorage.getItem("token")) {
      navigate("/login", { replace: true });
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/payouts/my");
      const data = response.data?.payouts;

      if (!Array.isArray(data)) {
        throw new Error("Invalid payout history response.");
      }

      setPayouts(data);
    } catch (err) {
      setError(err.message || "Failed to load payouts.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const fetchWallet = useCallback(async () => {
    if (!sessionStorage.getItem("token")) {
      navigate("/login", { replace: true });
      return;
    }

    try {
      setWalletLoading(true);
      setWalletError("");

      const response = await apiRequest("/wallet/summary");

      if (response.success && response.data?.wallet) {
        setWallet(response.data.wallet);
      } else {
        setWallet(null);
        setWalletError("Unable to load wallet balance.");
      }
    } catch (err) {
      setWallet(null);
      setWalletError(
        err.message || "Failed to load wallet balance."
      );
    } finally {
      setWalletLoading(false);
    }
  }, [navigate]);

  const handleRefresh = async () => {
    setSuccess("");
    await Promise.all([fetchPayouts(), fetchWallet()]);
  };

  useEffect(() => {
    let cancelled = false;

    const loadInitialData = async () => {
      if (!sessionStorage.getItem("token")) {
        navigate("/login", { replace: true });
        return;
      }

      const [payoutResult, walletResult] = await Promise.allSettled([
        apiRequest("/payouts/my"),
        apiRequest("/wallet/summary"),
      ]);

      if (cancelled) return;

      if (payoutResult.status === "fulfilled") {
        const data = payoutResult.value.data?.payouts;

        if (Array.isArray(data)) {
          setPayouts(data);
          setError("");
        } else {
          setError("Invalid payout history response.");
        }
      } else {
        setError(
          payoutResult.reason?.message || "Failed to load payouts."
        );
      }

      if (walletResult.status === "fulfilled") {
        const response = walletResult.value;

        if (response.success && response.data?.wallet) {
          setWallet(response.data.wallet);
          setWalletError("");
        } else {
          setWallet(null);
          setWalletError("Unable to load wallet balance.");
        }
      } else {
        setWallet(null);
        setWalletError(
          walletResult.reason?.message || "Failed to load wallet balance."
        );
      }

      setLoading(false);
      setWalletLoading(false);
    };

    loadInitialData();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess("");

    if (!wallet || walletLoading) {
      setError("Wallet balance is not available. Please try again.");
      return;
    }

    if (wallet.isFrozen) {
      setError("Your wallet is frozen. Payout requests are disabled.");
      return;
    }

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid payout amount.");
      return;
    }

    const availableBalance = Number(
      wallet.balances?.[form.currency] ?? 0
    );

    if (amount > availableBalance) {
      setError(
        `Insufficient ${form.currency} balance. Available balance: ${formatAmount(availableBalance)}`
      );
      return;
    }

    const idempotencyKey = form.idempotencyKey.trim();

    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(idempotencyKey)) {
      setError(
        "Request key must be 8-100 characters and contain only letters, numbers, hyphens or underscores."
      );
      return;
    }

    let paymentDetails;

    if (form.paymentMethod === "UPI") {
      const upiId = form.upiId.trim();

      if (!/^[\w.-]+@[\w.-]+$/.test(upiId)) {
        setError("Enter a valid UPI ID.");
        return;
      }

      paymentDetails = { upiId };
    } else {
      const email = form.email.trim();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError("Enter a valid email address.");
        return;
      }

      if (form.paymentMethod === "PAYPAL") {
        paymentDetails = { email };
      } else {
        paymentDetails = { giftCardEmail: email };
      }
    }

    try {
      setSubmitting(true);

      await apiRequest("/payouts", {
        method: "POST",
        body: JSON.stringify({
          currency: form.currency,
          amount,
          paymentMethod: form.paymentMethod,
          paymentDetails,
          idempotencyKey,
        }),
      });

      setSuccess("Payout request submitted successfully!");
      setForm({ ...INITIAL_FORM });

      await Promise.all([fetchPayouts(), fetchWallet()]);
    } catch (err) {
      setError(err.message || "Failed to submit payout request.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredPayouts = useMemo(() => {
    return payouts.filter((payout) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (payout.reference || "").toLowerCase().includes(searchText) ||
        String(payout._id || "").toLowerCase().includes(searchText) ||
        (payout.paymentMethod || "").toLowerCase().includes(searchText) ||
        (payout.currency || "").toLowerCase().includes(searchText) ||
        (payout.status || "").toLowerCase().includes(searchText);

      const matchesCurrency =
        currencyFilter === "ALL" ||
        payout.currency === currencyFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        payout.status === statusFilter;

      return matchesSearch && matchesCurrency && matchesStatus;
    });
  }, [payouts, search, currencyFilter, statusFilter]);

  const getStatusCount = (status) =>
    payouts.filter(
      (payout) => (payout.status || "").toUpperCase() === status
    ).length;

  const pendingCount = getStatusCount("PENDING");
  const completedCount = getStatusCount("COMPLETED");
  const rejectedCount = getStatusCount("REJECTED");
  const failedCount = getStatusCount("FAILED");

  const currencyTotals = useMemo(() => {
    return payouts.reduce((totals, payout) => {
      const currency = payout.currency || "UNKNOWN";

      totals[currency] =
        (totals[currency] || 0) + Number(payout.amount || 0);

      return totals;
    }, {});
  }, [payouts]);

  const formatAmount = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 6,
    });

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "—";
    }

    return parsedDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getStatusClass = (status) => {
    switch ((status || "").toUpperCase()) {
      case "COMPLETED":
      case "SUCCESS":
        return "vl-status vl-status-success";

      case "REJECTED":
      case "FAILED":
        return "vl-status vl-status-danger";

      case "PENDING":
        return "vl-status vl-status-warning";

      default:
        return "vl-status vl-status-neutral";
    }
  };

  const getPaymentMethodLabel = (value) =>
    PAYMENT_METHODS.find((method) => method.value === value)?.label ||
    value ||
    "—";

  const availableBalance = Number(
    wallet?.balances?.[form.currency] ?? 0
  );

  const isFrozen = Boolean(wallet?.isFrozen);

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content payouts-page">
        <header className="rewards-header">
          <div>
            <h1>My Payouts</h1>
            <p>Request and track your wallet payouts.</p>
          </div>

          <div className="payout-header-actions">
            <button
              type="button"
              className="transaction-refresh-icon"
              onClick={handleRefresh}
              disabled={loading || walletLoading || submitting}
              title="Refresh Payouts"
              aria-label="Refresh Payouts"
            >
              <span
                className={
                  loading || walletLoading ? "refresh-spinning" : ""
                }
              >
                ↻
              </span>
            </button>

            <div className="rewards-icon" aria-hidden="true">
              ₹
            </div>
          </div>
        </header>

        {isFrozen && (
          <div className="vl-alert vl-alert-critical" role="alert">
            <strong>Important: Wallet Frozen</strong>
            <span>
              Your wallet is frozen. New payout requests are disabled.
              Please contact the administrator for assistance.
            </span>
          </div>
        )}

        {walletError && (
          <div className="vl-alert vl-alert-error" role="alert">
            <strong>Wallet Error:</strong>
            <span>{walletError}</span>
            <button type="button" onClick={fetchWallet}>
              Retry
            </button>
          </div>
        )}

        {error && (
          <div className="vl-alert vl-alert-error" role="alert">
            <strong>Payout Error:</strong>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="vl-alert vl-alert-success" role="status">
            <strong>Success:</strong>
            <span>{success}</span>
          </div>
        )}

        <section className="rewards-summary-grid">
          <div className="rewards-summary-card">
            <span className="summary-label">Total Requests</span>
            <h2>{payouts.length}</h2>
            <p>All payout requests</p>
          </div>

          {CURRENCIES.filter(
            (currency) => currencyTotals[currency] !== undefined
          ).map((currency) => (
            <div className="rewards-summary-card" key={currency}>
              <span className="summary-label">
                {currency} Requested
              </span>
              <h2>{formatAmount(currencyTotals[currency])}</h2>
              <p>Total requested amount</p>
            </div>
          ))}

          <div className="rewards-summary-card payout-summary-pending">
            <span className="summary-label">Pending</span>
            <h2>{pendingCount}</h2>
            <p>Awaiting processing</p>
          </div>

          <div className="rewards-summary-card payout-summary-success">
            <span className="summary-label">Completed</span>
            <h2>{completedCount}</h2>
            <p>Successfully processed</p>
          </div>

          <div className="rewards-summary-card payout-summary-danger">
            <span className="summary-label">Rejected / Failed</span>
            <h2>{rejectedCount + failedCount}</h2>
            <p>Unsuccessful requests</p>
          </div>
        </section>

        <section className="rewards-history-card payout-form-card">
          <div className="rewards-card-header">
            <div>
              <h2>New Payout Request</h2>
              <p>Enter your payout details below.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="payout-form">
            <div className="payout-form-grid">
              <div className="payout-field">
                <label htmlFor="payout-currency">Currency</label>

                <select
                  id="payout-currency"
                  name="currency"
                  value={form.currency}
                  onChange={handleChange}
                  required
                >
                  {CURRENCIES.map((currency) => (
                    <option value={currency} key={currency}>
                      {currency}
                    </option>
                  ))}
                </select>

                <small>
                  {walletLoading
                    ? "Loading balance..."
                    : wallet
                      ? `Available: ${formatAmount(availableBalance)} ${form.currency}`
                      : "Balance unavailable"}
                </small>
              </div>

              <div className="payout-field">
                <label htmlFor="payout-amount">Amount</label>

                <input
                  id="payout-amount"
                  type="number"
                  name="amount"
                  value={form.amount}
                  onChange={handleChange}
                  min="0.000001"
                  step="any"
                  max={wallet ? availableBalance : undefined}
                  placeholder="Enter amount"
                  required
                />

                <small>
                  Available Balance:{" "}
                  {wallet
                    ? `${formatAmount(availableBalance)} ${form.currency}`
                    : "Not available"}
                </small>
              </div>

              <div className="payout-field">
                <label htmlFor="payout-method">Payment Method</label>

                <select
                  id="payout-method"
                  name="paymentMethod"
                  value={form.paymentMethod}
                  onChange={handleChange}
                  required
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option value={method.value} key={method.value}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </div>

              {form.paymentMethod === "UPI" ? (
                <div className="payout-field">
                  <label htmlFor="payout-upi">UPI ID</label>

                  <input
                    id="payout-upi"
                    type="text"
                    name="upiId"
                    value={form.upiId}
                    onChange={handleChange}
                    placeholder="example@bank"
                    required
                  />
                </div>
              ) : (
                <div className="payout-field">
                  <label htmlFor="payout-email">
                    {form.paymentMethod === "PAYPAL"
                      ? "PayPal Email"
                      : "Gift Card Email"}
                  </label>

                  <input
                    id="payout-email"
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Enter email address"
                    required
                  />
                </div>
              )}

              <div className="payout-field payout-full-width">
                <label htmlFor="payout-key">Unique Request Key</label>

                <input
                  id="payout-key"
                  type="text"
                  name="idempotencyKey"
                  value={form.idempotencyKey}
                  onChange={handleChange}
                  placeholder="Example: payout-request-001"
                  minLength="8"
                  maxLength="100"
                  pattern="[a-zA-Z0-9_-]+"
                  required
                />

                <small>
                  Use a new unique key for every new payout request.
                </small>
              </div>
            </div>

            <button
              type="submit"
              className="payout-submit-btn"
              disabled={
                submitting ||
                walletLoading ||
                !wallet ||
                isFrozen
              }
            >
              {submitting
                ? "Submitting..."
                : isFrozen
                  ? "Wallet Frozen"
                  : "Submit Payout Request"}
            </button>
          </form>
        </section>

        <section className="rewards-history-card">
          <div className="rewards-card-header">
            <div>
              <h2>Payout History</h2>
              <p>Your payout requests and processing details.</p>
            </div>

            <span className="reward-count">
              {filteredPayouts.length} of {payouts.length} Records
            </span>
          </div>

          <div className="transactions-toolbar">
            <input
              type="text"
              placeholder="Search reference, payment method or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search payouts"
            />

            <select
              value={currencyFilter}
              onChange={(e) => setCurrencyFilter(e.target.value)}
              aria-label="Filter by currency"
            >
              <option value="ALL">All Currencies</option>

              {[...new Set(
                payouts.map((payout) => payout.currency).filter(Boolean)
              )].map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="ALL">All Statuses</option>

              {[...new Set(
                payouts.map((payout) => payout.status).filter(Boolean)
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

          {loading ? (
            <p className="rewards-message">Loading payouts...</p>
          ) : error ? (
            <div className="vl-alert vl-alert-error" role="alert">
              <span>Payout history could not be loaded.</span>
              <button type="button" onClick={fetchPayouts}>
                Retry
              </button>
            </div>
          ) : filteredPayouts.length === 0 ? (
            <div className="rewards-empty">
              <span aria-hidden="true">₹</span>
              <h3>No Payouts Found</h3>
              <p>Try changing your search or filter settings.</p>
            </div>
          ) : (
            <div className="table-responsive payouts-table-wrapper">
              <table className="transactions-table rewards-table payouts-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Currency</th>
                    <th>Amount</th>
                    <th>Payment Method</th>
                    <th>Status</th>
                    <th>Failure Reason</th>
                    <th>Requested Date</th>
                    <th>Processed Date</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPayouts.map((payout) => (
                    <tr key={payout._id}>
                      <td className="payout-reference">
                        <span title={payout.reference || payout._id}>
                          {payout.reference || payout._id || "—"}
                        </span>
                      </td>

                      <td>
                        <span className="currency-badge">
                          {payout.currency || "—"}
                        </span>
                      </td>

                      <td className="reward-amount">
                        {formatAmount(payout.amount)}
                      </td>

                      <td>
                        {getPaymentMethodLabel(payout.paymentMethod)}
                      </td>

                      <td>
                        <span className={getStatusClass(payout.status)}>
                          {payout.status || "UNKNOWN"}
                        </span>
                      </td>

                      <td className="payout-failure-reason">
                        {payout.failureReason || "—"}
                      </td>

                      <td>{formatDate(payout.createdAt)}</td>
                      <td>{formatDate(payout.processedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Payouts;
