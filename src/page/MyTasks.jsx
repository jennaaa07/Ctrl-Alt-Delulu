import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import TaskItem from "../components/TaskItem";
import TaskEditModal from "../components/TaskEditModal";
import EmptyState from "../components/EmptyState";
import { sortTasks } from "../utils/priority"; // CHANGED

export default function MyTasks({
  tasks, loading, error, onClearError,
  onToggleTask, onDeleteTask, onEditTask,
  onChangePriority, pendingPriority = {},
}) {
  const [filter, setFilter] = useState("all"); // all | pending | completed
  const [documentFilter, setDocumentFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all"); // CHANGED: all | high | medium | low
  const [editingTask, setEditingTask] = useState(null);

  const documentOptions = useMemo(() => {
    const seen = new Map();
    tasks.forEach((t) => {
      if (t.documentId && !seen.has(t.documentId)) {
        seen.set(t.documentId, t.documentName || "Document");
      }
    });
    return [...seen.entries()];
  }, [tasks]);

  // CHANGED: every filter is applied one after another, then the result is sorted.
  // Because this runs on every render, a priority or deadline change re-sorts and re-filters at once.
  const visible = useMemo(() => {
    const filtered = tasks
      .filter((t) => (filter === "pending" ? !t.completed : filter === "completed" ? t.completed : true))
      .filter((t) => documentFilter === "all" || t.documentId === documentFilter)
      .filter((t) => priorityFilter === "all" || t.priority.toLowerCase() === priorityFilter);
    return sortTasks(filtered);
  }, [tasks, filter, documentFilter, priorityFilter]);

  const pendingCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.length - pendingCount;

  const siblingTitles = editingTask
    ? new Set(
        tasks
          .filter((t) => t.documentId === editingTask.documentId && t.id !== editingTask.id)
          .map((t) => t.title.trim().toLowerCase())
      )
    : new Set();

  return (
    <div>
      <h1>My Tasks</h1>
      <p className="muted">
        Tasks you've added from your analysed documents.
        {tasks.length > 0 && ` ${pendingCount} pending · ${completedCount} completed.`}
        {tasks.length > 0 && " Sorted by priority, then nearest deadline."}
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

            {/* CHANGED: both dropdowns sit together, each with a visible label */}
            <div className="tasks-filters">
              <label className="filter-field">
                Filter by priority
                <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
                  <option value="all">All Priorities</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </label>

              {documentOptions.length > 1 && (
                <label className="filter-field">
                  Document
                  <select value={documentFilter} onChange={(e) => setDocumentFilter(e.target.value)}>
                    <option value="all">All documents</option>
                    {documentOptions.map(([id, name]) => (
                      <option key={id} value={id}>{name}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </div>

          <div className="card">
            {visible.length === 0 && <p className="muted">No tasks in this view.</p>}
            {visible.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={onToggleTask}
                onDelete={onDeleteTask}
                onEdit={onEditTask ? setEditingTask : undefined}
                onPriorityChange={onChangePriority}
                priorityPending={pendingPriority[task.id]}
              />
            ))}
          </div>
        </>
      )}

      {editingTask && (
        <TaskEditModal
          task={editingTask}
          siblingTitles={siblingTitles}
          onSave={onEditTask}
          onClose={() => setEditingTask(null)}
        />
      )}
    </div>
  );
}