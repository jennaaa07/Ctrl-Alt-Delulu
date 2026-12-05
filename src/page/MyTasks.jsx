import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import TaskItem from "../components/TaskItem";
import EmptyState from "../components/EmptyState";

// CHANGED: tasks now come from Supabase, so we also receive loading, error and clearError
export default function MyTasks({ tasks, loading, error, onClearError, onToggleTask, onDeleteTask }) {
  const [filter, setFilter] = useState("all"); // all | pending | completed
  const [documentFilter, setDocumentFilter] = useState("all"); // CHANGED: filter by assignment

  // CHANGED: the documents that actually have tasks
  const documentOptions = useMemo(() => {
    const seen = new Map();
    tasks.forEach((t) => {
      if (t.documentId && !seen.has(t.documentId)) {
        seen.set(t.documentId, t.documentName || "Document");
      }
    });
    return [...seen.entries()];
  }, [tasks]);

  const visible = tasks
    .filter((t) => (filter === "pending" ? !t.completed : filter === "completed" ? t.completed : true))
    .filter((t) => documentFilter === "all" || t.documentId === documentFilter);

  const pendingCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.length - pendingCount;

  return (
    <div>
      <h1>My Tasks</h1>
      <p className="muted">
        Tasks you've added from your analysed documents.
        {tasks.length > 0 && ` ${pendingCount} pending · ${completedCount} completed`}
      </p>

      {error && (
        <div className="banner error">
          <span>{error}</span>
          <button onClick={onClearError}>Dismiss</button>
        </div>
      )}

      {loading ? (
        <div className="card" style={{ marginTop: 20 }}>
          <p className="muted">Loading your tasks…</p>
        </div>
      ) : tasks.length === 0 ? (
        <div className="card" style={{ marginTop: 20 }}>
          <EmptyState
            icon="✅"
            title="No tasks yet."
            message="Analyse a document, then use Extract tasks on the My Documents page to add tasks here."
          >
            <Link to="/documents" className="btn primary">Go to My Documents</Link>
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="tasks-toolbar">
            <div className="tabs">
              {[
                ["all", `All (${tasks.length})`],
                ["pending", `Pending (${pendingCount})`],
                ["completed", `Completed (${completedCount})`],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={`tab ${filter === value ? "active" : ""}`}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* CHANGED: see the tasks of one assignment */}
            {documentOptions.length > 1 && (
              <select
                value={documentFilter}
                onChange={(e) => setDocumentFilter(e.target.value)}
                aria-label="Filter tasks by document"
              >
                <option value="all">All documents</option>
                {documentOptions.map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
            )}
          </div>

          <div className="card">
            {visible.length === 0 && <p className="muted">No tasks in this view.</p>}
            {visible.map((task) => (
              <TaskItem key={task.id} task={task} onToggle={onToggleTask} onDelete={onDeleteTask} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}