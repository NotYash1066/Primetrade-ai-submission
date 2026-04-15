import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { TasksPage } from "./pages/TasksPage";

function AppShell() {
  const { logout, token, user } = useAuth();

  return (
    <BrowserRouter>
      <div className="layout">
        <header className="app-header">
          <div>
            <p className="eyebrow">Primetrade Assignment Demo</p>
            <h1>Secure REST API + React client</h1>
          </div>
          <nav className="nav-links">
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/tasks">Tasks</Link>
            {token ? (
              <button type="button" className="secondary" onClick={logout}>
                Logout {user?.email}
              </button>
            ) : (
              <>
                <Link to="/login">Login</Link>
                <Link to="/register">Register</Link>
              </>
            )}
          </nav>
        </header>

        <main>
          <Routes>
            <Route
              path="/"
              element={
                <Navigate to={token ? "/dashboard" : "/login"} replace />
              }
            />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/tasks" element={<TasksPage />} />
            </Route>
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default AppShell;
