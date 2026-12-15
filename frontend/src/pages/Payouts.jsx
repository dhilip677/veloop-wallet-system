
import { useEffect, useMemo, useState } from "react";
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

  // Fetch payout history
  const fetchPayouts = async () => {
    try {
      setLoading(true);

      const response = await apiRequest("/payouts/my");

      setPayouts(response.data?.payouts || []);
      setError("");
    } catch (err) {
      setError(err.message || "Failed to load payouts.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch wallet balance
  const fetchWallet = async () => {
    try {
      setWalletLoading(true);

      const response = await apiRequest("/wallet/summary");

      if (response.success && response.data?.wallet) {
        setWallet(response.data.wallet);
        setWalletError("");
      } else {
        setWalletError("Unable to load wallet balance.");
      }
    } catch (err) {
      setWalletError(
        err.message || "Failed to load wallet balance."
      );
    } finally {
      setWalletLoading(false);
    }
  };

  // Refresh payout history and wallet
  const handleRefresh = async () => {
    setError("");
    setSuccess("");

    await Promise.all([
      fetchPayouts(),
      fetchWallet(),
    ]);
  };

  useEffect(() => {
    fetchPayouts();
    fetchWallet();
  }, []);

  // Handle form inputs
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  // Submit payout request
  const handleSubmit = async (event) => {
    event.preventDefault();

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
        `Insufficient ${form.currency} balance. Available balance: ${availableBalance}`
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

      await Promise.all([
        fetchPayouts(),
        fetchWallet(),
      ]);
    } catch (err) {
      setError(err.message || "Failed to submit payout request.");
    } finally {
      setSubmitting(false);
    }
  };

  // Search and filters
  const filteredPayouts = useMemo(() => {
    return payouts.filter((payout) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (payout.reference || "").toLowerCase().includes(searchText) ||
        (payout._id || "").toLowerCase().includes(searchText) ||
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

  // Summary calculations
  const pendingCount = payouts.filter(
    (payout) => payout.status === "PENDING"
  ).length;

  const completedCount = payouts.filter(
    (payout) => payout.status === "COMPLETED"
  ).length;

  const rejectedCount = payouts.filter(
    (payout) => payout.status === "REJECTED"
  ).length;

  const failedCount = payouts.filter(
    (payout) => payout.status === "FAILED"
  ).length;

  const currencyTotals = payouts.reduce((totals, payout) => {
    const currency = payout.currency || "UNKNOWN";

    totals[currency] =
      (totals[currency] || 0) + Number(payout.amount || 0);

    return totals;
  }, {});

  const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 6,
    });
  };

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
        return "payout-status-success";

      case "REJECTED":
      case "FAILED":
        return "payout-status-danger";

      case "PENDING":
        return "payout-status-pending";

      default:
        return "payout-status-default";
    }
  };

  const getPaymentMethodLabel = (value) => {
    return (
      PAYMENT_METHODS.find((method) => method.value === value)?.label ||
      value ||
      "—"
    );
  };

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content payouts-page">

        {/* Page Header */}
        <div className="rewards-header">
          <div>
            <h1>My Payouts</h1>
            <p>Request and track your wallet payouts.</p>
          </div>

          <div className="payout-header-actions">
            <button
              type="button"
              className="transaction-refresh-icon"
              onClick={handleRefresh}
              disabled={loading || walletLoading}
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

            <div className="rewards-icon">₹</div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="rewards-summary-grid">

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

          <div className="rewards-summary-card">
            <span className="summary-label">Pending</span>
            <h2>{pendingCount}</h2>
            <p>Awaiting processing</p>
          </div>

          <div className="rewards-summary-card">
            <span className="summary-label">Completed</span>
            <h2>{completedCount}</h2>
            <p>Successfully processed</p>
          </div>

          <div className="rewards-summary-card">
            <span className="summary-label">Rejected / Failed</span>
            <h2>{rejectedCount + failedCount}</h2>
            <p>Unsuccessful requests</p>
          </div>

        </div>

        {/* New Payout Request Form */}
        <div className="rewards-history-card payout-form-card">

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
                    ? `Available: ${formatAmount(
                        wallet.balances?.[form.currency] ?? 0
                      )} ${form.currency}`
                    : walletError}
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
                  max={
                    wallet
                      ? wallet.balances?.[form.currency] ?? 0
                      : undefined
                  }
                  placeholder="Enter amount"
                  required
                />

                <small>
                  Available Balance:{" "}
                  {wallet
                    ? `${formatAmount(
                        wallet.balances?.[form.currency] ?? 0
                      )} ${form.currency}`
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
                  Use a new unique key for every payout request.
                </small>
              </div>

            </div>

            {walletError && (
              <p className="rewards-error">{walletError}</p>
            )}

            {error && (
              <p className="rewards-error">{error}</p>
            )}

            {success && (
              <p className="payout-success">{success}</p>
            )}

            <button
              type="submit"
              className="payout-submit-btn"
              disabled={
                submitting ||
                walletLoading ||
                !wallet ||
                Boolean(wallet.isFrozen)
              }
            >
              {submitting
                ? "Submitting..."
                : wallet?.isFrozen
                ? "Wallet Frozen"
                : "Submit Payout Request"}
            </button>

            {wallet?.isFrozen && (
              <p className="rewards-error">
                Your wallet is frozen. Please contact the administrator.
              </p>
            )}

          </form>
        </div>

        {/* Payout History */}
        <div className="rewards-history-card">

          <div className="rewards-card-header">
            <div>
              <h2>Payout History</h2>
              <p>Your payout requests and processing details.</p>
            </div>

            <span className="reward-count">
              {filteredPayouts.length} of {payouts.length} Records
            </span>
          </div>

          {/* Search and Filters */}
          <div className="transactions-toolbar">
            <input
              type="text"
              placeholder="Search reference, payment method or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={currencyFilter}
              onChange={(e) => setCurrencyFilter(e.target.value)}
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

          {loading && (
            <p className="rewards-message">Loading payouts...</p>
          )}

          {error && !loading && (
            <p className="rewards-error">{error}</p>
          )}

          {!loading && !error && filteredPayouts.length === 0 && (
            <div className="rewards-empty">
              <span>₹</span>
              <h3>No Payouts Found</h3>
              <p>Try changing your search or filter settings.</p>
            </div>
          )}

          {!loading && !error && filteredPayouts.length > 0 && (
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

        </div>

      </main>
    </div>
  );
}

export default Payouts;
