import { useMemo, useState } from "react";
import Avatar from "./Avatar";
import { todayString, formatShortDate } from "../../utils/calendar";
import { hoursOf, formatHours } from "../../utils/distribution";

const STATUSES = [
  ["pending", "Not Started"],
  ["in_progress", "In Progress"],
  ["completed", "Completed"],
];
const ORDER = { pending: 0, in_progress: 1, completed: 2 };

export default function TaskBoard({
  tasks, members, isOwner, canImport, myUserId,
  onAdd, onUpdate, onDelete, onImport, onDistribute, onRebalance, onAssign,
}) {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState("medium");
  const [adding, setAdding] = useState(false);
  const [op, setOp] = useState(null); // "import" | "distribute" | "even" | "rebalance" | null
  const [confirm, setConfirm] = useState(null); // "distribute" | "even"
  const [confirmId, setConfirmId] = useState(null);
  const [report, setReport] = useState(null);
  const [show, setShow] = useState("all"); // all | unassigned | a member id
  const today = todayString();

  const memberById = useMemo(() => new Map(members.map((m) => [m.userId, m])), [members]);
  const hasAssigned = tasks.some((t) => t.status === "pending" && t.assigneeId);
  const working = op !== null;

  const visible = useMemo(() => {
    const list = tasks.filter((t) =>
      show === "all" ? true : show === "unassigned" ? !t.assigneeId : t.assigneeId === show
    );
    return list.sort((a, b) => {
      if (ORDER[a.status] !== ORDER[b.status]) return ORDER[a.status] - ORDER[b.status];
      if (a.deadline && b.deadline && a.deadline !== b.deadline) return a.deadline < b.deadline ? -1 : 1;
      if (a.deadline && !b.deadline) return -1;
      if (!a.deadline && b.deadline) return 1;
      return a.title.localeCompare(b.title);
    });
  }, [tasks, show]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim() || adding) return;
    setAdding(true);
    const ok = await onAdd({ title, deadline, priority });
    if (ok) {
      setTitle("");
      setDeadline("");
    }
    setAdding(false);
  }

  async function startImport() {
    setOp("import");
    await onImport();
    setOp(null);
  }

  async function startDistribution(useAi) {
    setConfirm(null);
    setOp(useAi ? "distribute" : "even");
    const result = await onDistribute({ useAi });
    setOp(null);
    if (result) setReport(result);
  }

  function askDistribution(useAi) {
    // Re-dealing changes tasks that already have an owner, so ask first
    if (hasAssigned) setConfirm(useAi ? "distribute" : "even");
    else startDistribution(useAi);
  }

  async function startRebalance() {
    setOp("rebalance");
    const result = await onRebalance();
    setOp(null);
    if (result) setReport(result);
  }

  return (
    <section className="card">
      <div className="section-head">
        <h2>Tasks &amp; progress</h2>
      </div>

      {/* ---- Owner tools ---- */}
      {isOwner && (
        <div className="cb-tools">
          {canImport && (
            <button className="btn secondary small" disabled={working} onClick={startImport}>
              {op === "import" ? "Importing…" : "📥 Import Tasks from Document Hub"}
            </button>
          )}
          <button className="btn primary small" disabled={working || tasks.length === 0} onClick={() => askDistribution(true)}>
            {op === "distribute" ? "✨ Estimating and distributing…" : "✨ AI Task Distribution"}
          </button>
          <button className="btn secondary small" disabled={working || tasks.length === 0} onClick={startRebalance}>
            {op === "rebalance" ? "Rebalancing…" : "⚖️ Rebalance Tasks"}
          </button>
          <button className="tp-link" disabled={working || tasks.length === 0} onClick={() => askDistribution(false)}>
            {op === "even" ? "Distributing…" : "Distribute evenly (no AI)"}
          </button>
        </div>
      )}

      {confirm && (
        <div className="banner error cb-confirmbar" role="alert">
          <span>
            This re-assigns every task that hasn't been started. Completed and in-progress tasks stay with their owners.
          </span>
          <span className="cb-confirm">
            <button className="btn primary small" onClick={() => startDistribution(confirm === "distribute")}>Yes, distribute</button>
            <button className="btn secondary small" onClick={() => setConfirm(null)}>Cancel</button>
          </span>
        </div>
      )}

      {working && op !== "import" && (
        <p className="muted small" role="status">
          {op === "distribute" || op === "rebalance"
            ? "AI is estimating the effort of each task, then the work is shared fairly. This can take a few seconds…"
            : "Sharing the tasks…"}
        </p>
      )}

      {report && (
        <div className="cb-report" role="status">
          <div className="cb-report-head">
            <strong>{report.title}</strong>
            <button className="tp-link" onClick={() => setReport(null)}>Dismiss</button>
          </div>
          <p>{report.message}</p>
          {(report.aiEstimated > 0 || report.defaulted > 0) && (
            <p className="muted small">
              {report.aiEstimated > 0 && `${report.aiEstimated} estimated by AI. `}
              {report.defaulted > 0 && `${report.defaulted} used a default estimate (2 h, complexity 3), which the AI will replace next time. `}
            </p>
          )}
          {report.skipped > 0 && (
            <p className="muted small">{report.skipped} change{report.skipped === 1 ? " was" : "s were"} skipped because the task had just been started or completed.</p>
          )}
          <div className="cb-report-members">
            {report.members.map((m) => (
              <span key={m.name} className="cb-chip ok">{m.name}: {m.count} · {m.hours}</span>
            ))}
          </div>
          {report.moves.length > 0 && (
            <ul className="cb-report-moves">
              {report.moves.slice(0, 12).map((m, i) => (
                <li key={i}><strong>{m.title}</strong>: {m.fromName} → {m.toName}</li>
              ))}
              {report.moves.length > 12 && <li className="muted">…and {report.moves.length - 12} more</li>}
            </ul>
          )}
        </div>
      )}

      {/* ---- Add a task ---- */}
      <form className="cb-addtask" onSubmit={handleAdd}>
        <input type="text" value={title} maxLength={200} placeholder="Add a task for the group…" onChange={(e) => setTitle(e.target.value)} aria-label="Task name" />
        <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} aria-label="Due date (optional)" />
        <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button className="btn primary" type="submit" disabled={adding || !title.trim()}>Add</button>
      </form>

      {/* ---- Whose tasks to show ---- */}
      {tasks.length > 0 && (
        <div className="cb-showbar">
          <label className="filter-field">
            Show tasks of
            <select value={show} onChange={(e) => setShow(e.target.value)}>
              <option value="all">Everyone ({tasks.length})</option>
              <option value="unassigned">Unassigned ({tasks.filter((t) => !t.assigneeId).length})</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {(m.name || m.email) + (m.userId === myUserId ? " (you)" : "")} ({tasks.filter((t) => t.assigneeId === m.userId).length})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {tasks.length === 0 ? (
        <p className="muted">
          No shared tasks yet. Add one above{canImport ? ", or import the tasks you extracted from this document." : "."}
        </p>
      ) : visible.length === 0 ? (
        <p className="muted">No tasks to show for this selection.</p>
      ) : (
        visible.map((task) => {
          const done = task.status === "completed";
          const overdue = !done && task.deadline && task.deadline < today;
          const owner = memberById.get(task.assigneeId);
          const canChangeStatus = isOwner || !task.assigneeId || task.assigneeId === myUserId;
          const canDelete = isOwner || task.createdBy === myUserId;

          return (
            <div key={task.id} className={`cb-task ${done ? "done" : ""}`}>
              <input
                type="checkbox"
                checked={done}
                disabled={!canChangeStatus}
                title={canChangeStatus ? undefined : "Only the assignee or the owner can change this"}
                onChange={() => onUpdate(task.id, { status: done ? "pending" : "completed" })}
                aria-label={`Mark "${task.title}" as ${done ? "not done" : "done"}`}
              />

              <div className="cb-task-main">
                <div className="task-title">{task.title}</div>
                {task.description && <div className="task-desc">{task.description}</div>}
                <div className="cb-task-meta">
                  <span className={`dc-pill prio ${task.priority}`}>{task.priority[0].toUpperCase() + task.priority.slice(1)}</span>
                  <span className={overdue ? "overdue" : "muted"}>📅 {task.deadline ? formatShortDate(task.deadline) : "No due date"}{overdue && " (overdue)"}</span>
                  <span
                    className="cb-est"
                    title={task.estimateSource === "ai" ? "Estimated by AI" : task.estimateSource === "default" ? "Default estimate. Run AI Task Distribution for a better one" : "Not estimated yet"}
                  >
                    ⏱ {task.estimatedHours ? formatHours(hoursOf(task)) : "–"}
                    {task.estimateSource === "ai" && " · AI"}
                    {task.estimateSource === "default" && " · default"}
                  </span>
                  {task.complexity && <span className="cb-cx" title="Complexity from 1 (easy) to 5 (demanding)">Complexity {task.complexity}/5</span>}
                </div>

                {/* Who it is assigned to */}
                <div className="cb-assignee">
                  {isOwner && !done ? (
                    <select
                      value={task.assigneeId || ""}
                      onChange={(e) => onAssign(task.id, e.target.value || null)}
                      aria-label={`Assign "${task.title}"`}
                    >
                      <option value="">Unassigned</option>
                      {members.map((m) => (
                        <option key={m.userId} value={m.userId}>{m.name || m.email}</option>
                      ))}
                    </select>
                  ) : task.assigneeId ? (
                    <span className="cb-owner">
                      <Avatar name={owner?.name} email={owner?.email} url={owner?.avatarUrl} size={22} />
                      {owner ? owner.name || owner.email : "Former member"}
                    </span>
                  ) : (
                    <span className="muted small">Unassigned</span>
                  )}
                </div>
              </div>

              <select
                value={task.status}
                disabled={!canChangeStatus}
                onChange={(e) => onUpdate(task.id, { status: e.target.value })}
                aria-label={`Progress of ${task.title}`}
                className="cb-status"
              >
                {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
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