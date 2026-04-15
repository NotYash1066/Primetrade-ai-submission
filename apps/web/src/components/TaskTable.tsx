import type { Task } from "../types";

type TaskTableProps = {
  tasks: Task[];
  currentUserId?: string;
  isAdmin: boolean;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => Promise<void>;
};

export function TaskTable({
  tasks,
  currentUserId,
  isAdmin,
  onEdit,
  onDelete,
}: TaskTableProps) {
  if (tasks.length === 0) {
    return (
      <div className="card">No tasks yet. Create one to test the CRUD API.</div>
    );
  }

  return (
    <div className="card table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Title</th>
            <th>Status</th>
            <th>Owner</th>
            <th>Updated</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td>
                <strong>{task.title}</strong>
                <div className="muted">
                  {task.description || "No description"}
                </div>
              </td>
              <td>{task.status}</td>
              <td>
                {task.ownerId === currentUserId ? "You" : task.ownerId}
                {isAdmin && task.ownerId !== currentUserId
                  ? " (admin override available)"
                  : ""}
              </td>
              <td>{new Date(task.updatedAt).toLocaleString()}</td>
              <td className="button-row">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => onEdit(task)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => void onDelete(task.id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
