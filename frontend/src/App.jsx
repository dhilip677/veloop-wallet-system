
import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Wallet from "./pages/Wallet";
import Transactions from "./pages/Transactions";
import Rewards from "./pages/Rewards";
import Payouts from "./pages/Payouts";
import Profile from "./pages/Profile";
import AdminWallets from "./pages/AdminWallets";
import AuditLogs from "./pages/AuditLogs";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/wallet" element={<Wallet />} />
      <Route path="/transactions" element={<Transactions />} />
      <Route path="/rewards" element={<Rewards />} />
      <Route path="/payouts" element={<Payouts />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/admin-wallets" element={<AdminWallets />} />
      <Route path="/audit-logs" element={<AuditLogs />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
