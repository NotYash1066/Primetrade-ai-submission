import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function DashboardPage() {
  const { user } = useAuth();

  return (
    <section className="stack">
      <div className="card hero">
        <h1>Protected dashboard</h1>
        <p className="muted">
          JWT authentication is active. Your current role decides which API
          routes are available.
        </p>
        <div className="badge-row">
          <span className="badge">User: {user?.email}</span>
          <span className="badge">Role: {user?.role}</span>
        </div>
      </div>

      <div className="grid two-col">
        <article className="card">
          <h2>What this demo proves</h2>
          <ul>
            <li>
              Registration + login with hashed passwords and JWT responses
            </li>
            <li>Protected route access via the dashboard and tasks page</li>
            <li>
              RBAC: admins can inspect all users/tasks and override task
              ownership
            </li>
            <li>Structured backend errors surfaced directly in the UI</li>
          </ul>
        </article>
        <article className="card">
          <h2>Next step</h2>
          <p className="muted">
            Use the task workspace to create, update, or delete tasks against{" "}
            <code>/api/v1/tasks</code>.
          </p>
          <Link className="button-link" to="/tasks">
            Open the task manager
          </Link>
        </article>
      </div>
    </section>
  );
}
