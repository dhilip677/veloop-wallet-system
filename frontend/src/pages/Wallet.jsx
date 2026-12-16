
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import Sidebar from "../components/Sidebar";
import "../App.css";

function Wallet() {
  const navigate = useNavigate();

  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchWallet = async () => {
    if (!sessionStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/wallet/summary");

      if (response?.success && response?.data?.wallet) {
        setWallet(response.data.wallet);
      } else {
        setWallet(null);
        setError("Unable to load wallet details.");
      }
    } catch (err) {
      setError(err.message || "Failed to load wallet.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadInitialWallet = async () => {
      if (!sessionStorage.getItem("token")) {
        navigate("/login");
        return;
      }

      try {
        const response = await apiRequest("/wallet/summary");

        if (cancelled) return;

        if (response?.success && response?.data?.wallet) {
          setWallet(response.data.wallet);
          setError("");
        } else {
          setWallet(null);
          setError("Unable to load wallet details.");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load wallet.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadInitialWallet();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const currencies = [
    { code: "VE", name: "VE Balance" },
    { code: "SVE", name: "SVE Balance" },
    { code: "GEM", name: "GEM Balance" },
    { code: "TOKEN", name: "Token Balance" },
    { code: "SPIN", name: "Spin Balance" },
  ];

  const formatNumber = (value) =>
    Number(value || 0).toLocaleString("en-IN");

  const balances = wallet?.balances || {};
  const isFrozen = Boolean(wallet?.isFrozen);

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content wallet-page">
        <header className="topbar">
          <div>
            <h1>My Wallet</h1>
            <p>View and manage your wallet balances.</p>
          </div>
        </header>

        {loading ? (
          <section className="panel">
            <p>Loading wallet details...</p>
          </section>
        ) : error ? (
          <section className="panel">
            <div className="vl-alert vl-alert-error" role="alert">
              <strong>Wallet Error:</strong>
              <span>{error}</span>
            </div>

            <button type="button" onClick={fetchWallet}>
              Retry
            </button>
          </section>
        ) : wallet ? (
          <>
            {isFrozen && (
              <div className="vl-alert vl-alert-critical" role="alert">
                <strong>Important: Wallet Frozen</strong>
                <span>
                  Your wallet is currently frozen. Wallet operations
                  may be restricted. Please contact the administrator
                  for assistance.
                </span>
              </div>
            )}

            <section className="wallet-overview">
              <div className={`panel ${isFrozen ? "vl-card-critical" : ""}`}>
                <p>Available VE Balance</p>

                <h1>
                  {formatNumber(balances.VE)} VE
                </h1>

                <div className="wallet-status-row">
                  <span>Wallet Status:</span>

                  <span
                    className={`vl-status ${
                      isFrozen
                        ? "vl-status-danger"
                        : "vl-status-success"
                    }`}
                  >
                    {isFrozen ? "Frozen" : "Active"}
                  </span>
                </div>
              </div>
            </section>

            <section className="wallet-grid">
              {currencies.map((currency) => (
                <div className="panel wallet-card" key={currency.code}>
                  <p>{currency.name}</p>

                  <h2>
                    {formatNumber(balances[currency.code])}
                  </h2>

                  <small>{currency.code}</small>
                </div>
              ))}
            </section>
          </>
        ) : (
          <section className="panel">
            <p>Wallet information is currently unavailable.</p>

            <button type="button" onClick={fetchWallet}>
              Retry
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

export default Wallet;
