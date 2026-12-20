
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { apiRequest } from "../services/api";
import "../App.css";

const INITIAL_FORM = {
  payoutOptionId: "",
  upiId: "",
  email: "",
  idempotencyKey: "",
};

const PAYMENT_METHOD_LABELS = {
  UPI: "UPI",
  PAYPAL: "PayPal",
  AMAZON_GIFT_CARD: "Amazon Gift Card",
  GOOGLE_PLAY_GIFT_CARD: "Google Play Gift Card",
};

function Payouts() {
  const navigate = useNavigate();

  const [payouts, setPayouts] = useState([]);
  const [payoutOptions, setPayoutOptions] = useState([]);
  const [wallet, setWallet] = useState(null);

  const [loading, setLoading] = useState(true);
  const [walletLoading, setWalletLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [walletError, setWalletError] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState(INITIAL_FORM);

  const [search, setSearch] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const selectedOption = useMemo(
    () =>
      payoutOptions.find(
        (option) => option._id === form.payoutOptionId
      ) || null,
    [payoutOptions, form.payoutOptionId]
  );

  const formatAmount = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 6,
    });

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const fetchPayouts = useCallback(async () => {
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
  }, []);

  const fetchWallet = useCallback(async () => {
    try {
      setWalletLoading(true);
      setWalletError("");

      const response = await apiRequest("/wallet/summary");

      if (!response.success || !response.data?.wallet) {
        throw new Error("Unable to load wallet balance.");
      }

      setWallet(response.data.wallet);
    } catch (err) {
      setWallet(null);
      setWalletError(err.message || "Failed to load wallet.");
    } finally {
      setWalletLoading(false);
    }
  }, []);

  const fetchPayoutOptions = useCallback(async () => {
    try {
      setOptionsLoading(true);
      setOptionsError("");

      const response = await apiRequest("/payout/options");

      if (!response.success || !Array.isArray(response.options)) {
        throw new Error("Invalid payout options response.");
      }

      const activeOptions = response.options.filter(
        (option) =>
          option.active !== false &&
          option._id &&
          option.method &&
          Number(option.requiredAmount) > 0
      );

      setPayoutOptions(activeOptions);

      setForm((previous) => ({
        ...previous,
        payoutOptionId: activeOptions.some(
          (option) => option._id === previous.payoutOptionId
        )
          ? previous.payoutOptionId
          : activeOptions[0]?._id || "",
      }));
    } catch (err) {
      setPayoutOptions([]);
      setOptionsError(
        err.message || "Failed to load payout options."
      );
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  const handleRefresh = async () => {
    setSuccess("");
    await Promise.all([
      fetchPayouts(),
      fetchWallet(),
      fetchPayoutOptions(),
    ]);
  };

  useEffect(() => {
    if (!sessionStorage.getItem("token")) {
      navigate("/login", { replace: true });
      return;
    }

    fetchPayouts();
    fetchWallet();
    fetchPayoutOptions();
  }, [navigate, fetchPayouts, fetchWallet, fetchPayoutOptions]);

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

    if (!selectedOption) {
      setError("Please select a valid payout option.");
      return;
    }

    if (!wallet || walletLoading) {
      setError("Wallet balance is not available.");
      return;
    }

    if (wallet.isFrozen) {
      setError("Your wallet is frozen. Payout requests are disabled.");
      return;
    }

    const requiredAmount = Number(selectedOption.requiredAmount);
    const availableBalance = Number(
      wallet.balances?.[selectedOption.currency] ?? 0
    );

    if (
      !Number.isFinite(requiredAmount) ||
      requiredAmount <= 0
    ) {
      setError("Invalid payout option amount.");
      return;
    }

    if (requiredAmount > availableBalance) {
      setError(
        `Insufficient ${selectedOption.currency} balance. Available: ${formatAmount(availableBalance)}`
      );
      return;
    }

    const idempotencyKey = form.idempotencyKey.trim();

    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(idempotencyKey)) {
      setError(
        "Request key must contain 8-100 letters, numbers, hyphens or underscores."
      );
      return;
    }

    let paymentDetails;

    if (selectedOption.method === "UPI") {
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

      if (selectedOption.method === "PAYPAL") {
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
          payoutOptionId: selectedOption._id,
          paymentMethod: selectedOption.method,
          paymentDetails,
          idempotencyKey,
        }),
      });

      setSuccess("Payout request submitted successfully!");

      setForm({
        ...INITIAL_FORM,
        payoutOptionId: selectedOption._id,
      });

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

      const matchesSearch = [
        payout.reference,
        payout._id,
        payout.paymentMethod,
        payout.currency,
        payout.status,
      ].some((value) =>
        String(value || "").toLowerCase().includes(searchText)
      );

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

  const currencyTotals = useMemo(
    () =>
      payouts.reduce((totals, payout) => {
        const currency = payout.currency || "UNKNOWN";
        totals[currency] =
          (totals[currency] || 0) + Number(payout.amount || 0);
        return totals;
      }, {}),
    [payouts]
  );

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
    PAYMENT_METHOD_LABELS[value] || value || "—";

  const availableBalance = Number(
    wallet?.balances?.[selectedOption?.currency] ?? 0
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
              disabled={loading || walletLoading || optionsLoading || submitting}
              title="Refresh Payouts"
              aria-label="Refresh Payouts"
            >
              <span
                className={
                  loading || walletLoading || optionsLoading
                    ? "refresh-spinning"
                    : ""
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
              Please contact the administrator.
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

        {optionsError && (
          <div className="vl-alert vl-alert-error" role="alert">
            <strong>Payout Options Error:</strong>
            <span>{optionsError}</span>
            <button type="button" onClick={fetchPayoutOptions}>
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

          {Object.entries(currencyTotals).map(([currency, total]) => (
            <div className="rewards-summary-card" key={currency}>
              <span className="summary-label">{currency} Requested</span>
              <h2>{formatAmount(total)}</h2>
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
              <p>Select an available payout option.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="payout-form">
            {optionsLoading ? (
              <p className="rewards-message">Loading payout options...</p>
            ) : payoutOptions.length === 0 ? (
              <div className="rewards-empty">
                <h3>No Payout Options Available</h3>
                <p>Please try again later or contact the administrator.</p>
              </div>
            ) : (
              <>
                <div className="payout-form-grid">
                  <div className="payout-field payout-full-width">
                    <label htmlFor="payout-option">
                      Available Payout Option
                    </label>

                    <select
                      id="payout-option"
                      name="payoutOptionId"
                      value={form.payoutOptionId}
                      onChange={handleChange}
                      required
                    >
                      {payoutOptions.map((option) => (
                        <option value={option._id} key={option._id}>
                          {option.name} — {option.currency}{" "}
                          {formatAmount(option.requiredAmount)} → ₹
                          {formatAmount(option.payoutAmount)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedOption && (
                    <>
                      <div className="payout-field">
                        <label>Wallet Amount Required</label>
                        <input
                          type="text"
                          value={`${formatAmount(selectedOption.requiredAmount)} ${selectedOption.currency}`}
                          readOnly
                        />
                        <small>
                          Available balance: {formatAmount(availableBalance)}{" "}
                          {selectedOption.currency}
                        </small>
                      </div>

                      <div className="payout-field">
                        <label>Payout Value</label>
                        <input
                          type="text"
                          value={`₹ ${formatAmount(selectedOption.payoutAmount)}`}
                          readOnly
                        />
                      </div>

                      <div className="payout-field">
                        <label>Payment Method</label>
                        <input
                          type="text"
                          value={getPaymentMethodLabel(selectedOption.method)}
                          readOnly
                        />
                      </div>

                      {selectedOption.method === "UPI" ? (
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
                            {selectedOption.method === "PAYPAL"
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
                    </>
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
                    !selectedOption ||
                    isFrozen
                  }
                >
                  {submitting
                    ? "Submitting..."
                    : isFrozen
                      ? "Wallet Frozen"
                      : "Submit Payout Request"}
                </button>
              </>
            )}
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
                    <th>Wallet Amount</th>
                    <th>Payout Value</th>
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
                        ₹ {formatAmount(payout.payoutAmount)}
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
