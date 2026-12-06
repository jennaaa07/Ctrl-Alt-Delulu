import { useMemo, useState } from "react";
import EmptyState from "../EmptyState";
import { TASK_CATEGORIES } from "../../constants/taskOptions";
import { formatShortDate, statusInfo } from "../../utils/calendar";

export default function TaskPanel({
  tasks, subtasksByTask, loading, selectedDate, onClearDate, onAdd, onOpen, onToggle, today,
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [sortDir, setSortDir] = useState("asc"); // nearest deadline first

  const visible = useMemo(() => {
    const text = search.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (selectedDate && t.dueDate !== selectedDate) return false;
      if (text && !`${t.title} ${t.description} ${t.category}`.toLowerCase().includes(text)) return false;
      if (category !== "all" && t.category !== category) return false;
      if (priority !== "all" && t.priority.toLowerCase() !== priority) return false;
      if (status === "overdue" && statusInfo(t, today).key !== "overdue") return false;
      if (["pending", "in_progress", "completed"].includes(status) && t.status !== status) return false;
      return true;
    });

    return list.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return a.title.localeCompare(b.title);
      if (!a.dueDate) return 1; // tasks without a date go last
      if (!b.dueDate) return -1;
      if (a.dueDate !== b.dueDate) {
        const earlier = a.dueDate < b.dueDate ? -1 : 1;
        return sortDir === "asc" ? earlier : -earlier;
      }
      return a.title.localeCompare(b.title);
    });
  }, [tasks, search, category, priority, status, sortDir, selectedDate, today]);

  return (
    <section className="card dc-tasks">
      <div className="section-head">
        <div>
          <h2>Tasks</h2>
          <p className="muted small">{visible.length} of {tasks.length} shown</p>
        </div>
        <button className="btn primary" onClick={onAdd}>+ Add Task</button>
      </div>

      {selectedDate && (
        <div className="dc-datefilter">
          Showing tasks due <strong>{formatShortDate(selectedDate)}</strong>
          <button className="tp-link" onClick={onClearDate}>Clear</button>
        </div>
      )}

      <input
        className="search"
        type="search"
        placeholder="Search tasks..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search tasks"
        style={{ marginTop: 0 }}
      />

      <div className="dc-filters">
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="all">All categories</option>
          {TASK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Filter by priority">
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="all">All statuses</option>
          <option value="pending">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="overdue">Overdue</option>
        </select>
        <button
          className="btn secondary small"
          onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
          aria-label="Change deadline sort order"
        >
          Deadline {sortDir === "asc" ? "↑ nearest first" : "↓ latest first"}
        </button>
      </div>

      {loading ? (
        <p className="muted">Loading your tasks…</p>
      ) : tasks.length === 0 ? (
        <EmptyState icon="🗓️" title="No tasks yet." message="Add your first task, or extract tasks from an analysed document.">
          <button className="btn primary" onClick={onAdd}>+ Add Task</button>
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState icon="🔍" title="No tasks match your filters." />
      ) : (
        <div className="dc-list">
          {visible.map((task) => {
            const info = statusInfo(task, today);
            const subs = subtasksByTask.get(task.id) || [];
            const doneSubs = subs.filter((s) => s.completed).length;
            return (
              <div key={task.id} className={`dc-task ${task.completed ? "done" : ""}`}>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => onToggle(task.id)}
                  aria-label={`Mark "${task.title}" as ${task.completed ? "not completed" : "completed"}`}
                />
                <button className="dc-task-main" onClick={() => onOpen(task.id)}>
                  <span className="dc-task-title">{task.title}</span>
                  <span className="dc-task-meta">
                    <span className="dc-cat">{task.category}</span>
                    <span className={`dc-pill prio ${task.priority.toLowerCase()}`}>{task.priority}</span>
                    <span className={`dc-pill status ${info.key}`}>{info.label}</span>
                    <span className={`dc-due ${info.key === "overdue" ? "overdue" : ""}`}>📅 {formatShortDate(task.dueDate)}</span>
                    {subs.length > 0 && <span className="muted">☑ {doneSubs}/{subs.length}</span>}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}