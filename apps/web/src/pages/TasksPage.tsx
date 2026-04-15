import { useCallback, useEffect, useMemo, useState } from "react";
import { TaskForm, type TaskFormValues } from "../components/TaskForm";
import { TaskTable } from "../components/TaskTable";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import type { ApiError, Task } from "../types";

export function TasksPage() {
  const { token, user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isAdmin = user?.role === "ADMIN";

  const loadTasks = useCallback(async () => {
    if (!token) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await apiRequest<Task[]>("/tasks", { token });
      setTasks(response);
    } catch (caught) {
      const apiError = caught as ApiError;
      setError(apiError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  async function handleSubmit(values: TaskFormValues): Promise<void> {
    if (!token) {
      return;
    }

    setError(null);
    setMessage(null);

    try {
      if (editingTask) {
        await apiRequest<Task>(`/tasks/${editingTask.id}`, {
          method: "PATCH",
          token,
          body: values,
        });
        setMessage("Task updated successfully.");
        setEditingTask(null);
      } else {
        await apiRequest<Task>("/tasks", {
          method: "POST",
          token,
          body: values,
        });
        setMessage("Task created successfully.");
      }
      await loadTasks();
    } catch (caught) {
      const apiError = caught as ApiError;
      setError(apiError.message);
    }
  }

  async function handleDelete(taskId: string): Promise<void> {
    if (!token) {
      return;
    }

    setError(null);
    setMessage(null);
    try {
      await apiRequest<void>(`/tasks/${taskId}`, {
        method: "DELETE",
        token,
      });
      setMessage("Task deleted successfully.");
      if (editingTask?.id === taskId) {
        setEditingTask(null);
      }
      await loadTasks();
    } catch (caught) {
      const apiError = caught as ApiError;
      setError(apiError.message);
    }
  }

  const helperText = useMemo(() => {
    if (isAdmin) {
      return "Admin mode: you can view every task and override ownership for updates/deletes.";
    }

    return "User mode: you can only see and manage your own tasks.";
  }, [isAdmin]);

  return (
    <section className="stack">
      <div className="card">
        <h1>Task manager</h1>
        <p className="muted">{helperText}</p>
        <div className="badge-row">
          <span className="badge">JWT required</span>
          <span className="badge">Endpoint: /api/v1/tasks</span>
        </div>
      </div>

      {message ? <div className="message success">{message}</div> : null}
      {error ? <div className="message error">{error}</div> : null}

      <TaskForm
        initialTask={editingTask}
        onSubmit={handleSubmit}
        onCancelEdit={() => setEditingTask(null)}
      />

      {loading ? (
        <div className="card">Loading tasks…</div>
      ) : (
        <TaskTable
          tasks={tasks}
          currentUserId={user?.id}
          isAdmin={Boolean(isAdmin)}
          onEdit={setEditingTask}
          onDelete={handleDelete}
        />
      )}
    </section>
  );
}
