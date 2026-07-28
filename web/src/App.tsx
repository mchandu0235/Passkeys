import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthPage } from "./components/AuthPage";
import { Dashboard } from "./components/Dashboard";
import { useAuth } from "./hooks/useAuth";
import { DemoLayout } from "./pages/DemoPage";
import { DocsPage } from "./pages/DocsPage";
import "./App.css";

function DemoRoute() {
  const { user, loading, applyAuth, logout, setUser, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="page">
        <p className="brand">Passkey Auth</p>
        <p>Loading…</p>
      </div>
    );
  }

  return (
    <DemoLayout>
      {isAuthenticated && user ? (
        <Dashboard user={user} onUserUpdate={setUser} onLogout={logout} />
      ) : (
        <AuthPage onAuth={applyAuth} />
      )}
    </DemoLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DemoRoute />} />
        <Route path="/docs" element={<DocsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
