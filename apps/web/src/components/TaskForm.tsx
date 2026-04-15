import { useEffect, useState } from "react";
import type { Task, TaskStatus } from "../types";

export type TaskFormValues = {
  title: string;
  description: string;
  status: TaskStatus;
};

type TaskFormProps = {
  initialTask?: Task | null;
  onSubmit: (values: TaskFormValues) => Promise<void>;
  onCancelEdit?: () => void;
};

const defaultValues: TaskFormValues = {
  title: "",
  description: "",
  status: "TODO",
};

export function TaskForm({
  initialTask,
  onSubmit,
  onCancelEdit,
}: TaskFormProps) {
  const [values, setValues] = useState<TaskFormValues>(defaultValues);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!initialTask) {
      setValues(defaultValues);
      return;
    }

    setValues({
      title: initialTask.title,
      description: initialTask.description ?? "",
      status: initialTask.status,
    });
  }, [initialTask]);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(values);
      if (!initialTask) {
        setValues(defaultValues);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form card" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          name="title"
          value={values.title}
          onChange={(event) =>
            setValues((current) => ({ ...current, title: event.target.value }))
          }
          minLength={3}
          maxLength={120}
          required
        />
      </div>

      <div>
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          name="description"
          value={values.description}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              description: event.target.value,
            }))
          }
          rows={4}
          maxLength={500}
        />
      </div>

      <div>
        <label htmlFor="status">Status</label>
        <select
          id="status"
          name="status"
          value={values.status}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              status: event.target.value as TaskStatus,
            }))
          }
        >
          <option value="TODO">TODO</option>
          <option value="IN_PROGRESS">IN_PROGRESS</option>
          <option value="DONE">DONE</option>
        </select>
      </div>

      <div className="button-row">
        <button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : initialTask ? "Update task" : "Create task"}
        </button>
        {initialTask && onCancelEdit ? (
          <button type="button" className="secondary" onClick={onCancelEdit}>
            Cancel edit
          </button>
        ) : null}
      </div>
    </form>
  );
}
