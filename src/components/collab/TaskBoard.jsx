import { useState } from "react";
import { statusInfo, formatShortDate, todayString } from "../../utils/calendar";
import { TASK_STATUSES } from "../../constants/taskOptions";

const ORDER = { pending: 0, in_progress: 1, completed: 2 };

export default function TaskBoard({ tasks, isOwner, myUserId, onAdd, onUpdate, onDelete, onImport }) {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState("medium");
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState(null);
  const today = todayString();

  const sorted = [...tasks].sort((a, b) => {
    if (ORDER[a.status] !== ORDER[b.status]) return ORDER[a.status] - ORDER[b.status];
    if (a.deadline && b.deadline && a.deadline !== b.deadline) return a.deadline < b.deadline ? -1 : 1;
    if (a.deadline && !b.deadline) return -1;
    if (!a.deadline && b.deadline) return 1;
    return a.title.localeCompare(b.title);
  });

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    const ok = await onAdd({ title, deadline, priority }); // true when it worked
    if (ok) {
      setTitle("");
      setDeadline("");
    }
    setBusy(false);
  }

  return (
    <section className="card">
      <div className="section-head">
        <h2>Shared tasks</h2>
        {isOwner && (
          <button className="btn secondary small" disabled={busy} onClick={async () => { setBusy(true); await onImport(); setBusy(false); }}>
            Import my extracted tasks
          </button>
        )}
      </div>

      <form className="cb-addtask" onSubmit={handleAdd}>
        <input type="text" value={title} maxLength={200} placeholder="Add a task for the group…" onChange={(e) => setTitle(e.target.value)} aria-label="Task name" />
        <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} aria-label="Due date (optional)" />
        <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button className="btn primary" type="submit" disabled={busy || !title.trim()}>Add</button>
      </form>

      {sorted.length === 0 ? (
        <p className="muted">No shared tasks yet. Add one above{isOwner ? ", or import the tasks you extracted from this document." : "."}</p>
      ) : (
        sorted.map((task) => {
          const done = task.status === "completed";
          const overdue = !done && task.deadline && task.deadline < today;
          const canDelete = isOwner || task.createdBy === myUserId;
          return (
            <div key={task.id} className={`cb-task ${done ? "done" : ""}`}>
              <input
                type="checkbox"
                checked={done}
                onChange={() => onUpdate(task.id, { status: done ? "pending" : "completed" })}
                aria-label={`Mark "${task.title}" as ${done ? "not done" : "done"}`}
              />
              <div className="cb-task-main">
                <div className="task-title">{task.title}</div>
                {task.description && <div className="task-desc">{task.description}</div>}
                <div className="cb-task-meta">
                  <span className={`dc-pill prio ${task.priority}`}>{task.priority[0].toUpperCase() + task.priority.slice(1)}</span>
                  <span className={overdue ? "overdue" : "muted"}>📅 {task.deadline ? formatShortDate(task.deadline) : "No due date"}{overdue && " (overdue)"}</span>
                  {task.updatedBy && <span className="muted small">{task.updatedByName ? `updated by ${task.updatedByName}` : ""}</span>}
                </div>
              </div>
              <select
                value={task.status}
                onChange={(e) => onUpdate(task.id, { status: e.target.value })}
                aria-label={`Progress of ${task.title}`}
                className="cb-status"
              >
                {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              {canDelete && (
                confirmId === task.id ? (
                  <span className="cb-confirm">
                    <button className="btn danger small" onClick={() => { setConfirmId(null); onDelete(task); }}>Delete</button>
                    <button className="btn secondary small" onClick={() => setConfirmId(null)}>No</button>
                  </span>
                ) : (
                  <button className="icon-btn" aria-label={`Delete ${task.title}`} onClick={() => setConfirmId(task.id)}>🗑️</button>
                )
              )}
            </div>
          );
        })
      )}
    </section>
  );
}