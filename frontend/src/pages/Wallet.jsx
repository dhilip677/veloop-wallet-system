
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../services/api'
import Sidebar from '../components/Sidebar'
import '../App.css'

function Wallet() {
  const navigate = useNavigate()

  const [wallet, setWallet] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchWallet = async () => {
      if (!sessionStorage.getItem('token')) {
        navigate('/login')
        return
      }

      try {
        const response = await apiRequest('/wallet/summary')

        if (response.success) {
          setWallet(response.data.wallet)
        } else {
          setError('Unable to load wallet details.')
        }
      } catch (err) {
        setError(err.message || 'Failed to load wallet.')
      } finally {
        setLoading(false)
      }
    }

    fetchWallet()
  }, [navigate])

  const currencies = [
    { code: 'VE', name: 'VE Balance' },
    { code: 'SVE', name: 'SVE Balance' },
    { code: 'GEM', name: 'GEM Balance' },
    { code: 'TOKEN', name: 'Token Balance' },
    { code: 'SPIN', name: 'Spin Balance' }
  ]

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content wallet-page">

        <header className="topbar">
          <div>
            <h2>My Wallet</h2>
            <p>View and manage your wallet balances.</p>
          </div>
        </header>

        {loading ? (
          <div className="panel">
            <p>Loading wallet details...</p>
          </div>
        ) : error ? (
          <div className="panel">
            <p style={{ color: 'red' }}>{error}</p>
            <button onClick={() => window.location.reload()}>
              Retry
            </button>
          </div>
        ) : wallet ? (
          <>
            <section className="wallet-overview">
              <div className="panel">
                <p>Available VE Balance</p>
                <h1>{wallet.balances.VE ?? 0} VE</h1>
                <span>
                  Wallet Status: {wallet.isFrozen ? 'Frozen' : 'Active'}
                </span>
              </div>
            </section>

            <section className="wallet-grid">
              {currencies.map((currency) => (
                <div className="panel wallet-card" key={currency.code}>
                  <p>{currency.name}</p>
                  <h2>{wallet.balances[currency.code] ?? 0}</h2>
                  <small>{currency.code}</small>
                </div>
              ))}
            </section>
          </>
        ) : null}

      </main>
    </div>
  )
}

export default Wallet
