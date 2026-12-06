import { useEffect, useState } from "react";
import { TASK_CATEGORIES, TASK_STATUSES, REMINDERS, PRIORITY_CHOICES } from "../../constants/taskOptions";
import { validateTaskFields } from "../../utils/taskForm";
import { statusInfo, formatShortDate } from "../../utils/calendar";
import "../../tasks.css";

// The form values for a task (priority is "auto" unless the user chose it by hand)
const toForm = (task) => ({
  title: task.title,
  description: task.description || "",
  startDate: task.startDate || "",
  dueDate: task.dueDate || "",
  priority: task.priorityIsManual ? task.priority.toLowerCase() : "auto",
  status: task.status,
  category: task.category,
  reminder: task.reminder,
});

// Only the fields the user actually changed
function diff(form, task) {
  const base = toForm(task);
  const changes = {};
  if (form.title.trim() !== base.title) changes.title = form.title.trim();
  if (form.description.trim() !== base.description) changes.description = form.description.trim();
  ["startDate", "dueDate", "priority", "status", "category", "reminder"].forEach((key) => {
    if (form[key] !== base[key]) changes[key] = form[key];
  });
  return changes;
}

export default function TaskDrawer({ task, subtasks, today, onSave, onDelete, onClose, subtaskActions }) {
  const [form, setForm] = useState(() => toForm(task));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [newSubtask, setNewSubtask] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");
  const [subError, setSubError] = useState("");
  const [subBusy, setSubBusy] = useState(false);

  // If the task changes (after saving, or from the list), show its new values
  const signature = [task.id, task.title, task.description, task.startDate, task.dueDate, task.priority,
    task.priorityIsManual, task.status, task.category, task.reminder].join("|");
  useEffect(() => {
    setForm(toForm(task));
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !saving && !deleting && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, saving, deleting]);

  const changes = diff(form, task);
  const dirty = Object.keys(changes).length > 0;
  const info = statusInfo(task, today);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const doneCount = subtasks.filter((s) => s.completed).length;
  const percent = subtasks.length ? Math.round((doneCount / subtasks.length) * 100) : 0;

  async function handleSave() {
    if (saving || !dirty) return;
    setError("");
    const found = validateTaskFields(form, { requireDue: Boolean(task.dueDate) });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await onSave(task.id, changes);
    } catch (err) {
      setError(err.message || "Could not save your changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError("");
    try {
      await onDelete(task.id); // the page closes the drawer when it worked
    } catch (err) {
      setError(err.message || "Could not delete the task.");
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  // Runs one subtask action and shows its error, if any
  async function runSub(action) {
    if (subBusy) return false;
    setSubBusy(true);
    setSubError("");
    try {
      await action();
      return true;
    } catch (err) {
      setSubError(err.message || "Something went wrong.");
      return false;
    } finally {
      setSubBusy(false);
    }
  }

  async function addSubtask() {
    const title = newSubtask.trim();
    if (!title) return;
    if (await runSub(() => subtaskActions.add(task.id, [title]))) setNewSubtask("");
  }

  async function saveSubtaskEdit(id) {
    const original = subtasks.find((s) => s.id === id);
    if (!editingText.trim()) {
      setSubError("A subtask can't be empty.");
      return;
    }
    if (original && editingText.trim() === original.title) {
      setEditingId(null);
      return;
    }
    if (await runSub(() => subtaskActions.rename(id, editingText))) setEditingId(null);
  }

  const busy = saving || deleting;

  return (
    <div className="dc-drawer-overlay" onClick={() => !busy && onClose()}>
      <aside className="dc-drawer" role="dialog" aria-modal="true" aria-label="Task details" onClick={(e) => e.stopPropagation()}>
        <div className="dc-drawer-head">
          <div>
            <h2>Task details</h2>
            <span className={`dc-pill status ${info.key}`}>{info.label}</span>
          </div>
          <button className="icon-btn" onClick={onClose} disabled={busy} aria-label="Close details">✕</button>
        </div>

        <div className="dc-drawer-body">
          {error && <div className="banner error" role="alert" style={{ marginTop: 0 }}><span>{error}</span></div>}
          {task.documentName && <p className="muted small">📄 From document: {task.documentName}</p>}

          <label>
            Task name
            <input type="text" value={form.title} maxLength={200} disabled={busy} onChange={set("title")} aria-invalid={Boolean(errors.title)} />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </label>

          <label>
            Description
            <textarea className="te-textarea" rows={3} value={form.description} maxLength={2000} disabled={busy} onChange={set("description")} placeholder="No description" />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </label>

          <div className="dc-row">
            <label>
              Start date
              <input type="date" value={form.startDate} disabled={busy} onChange={set("startDate")} />
              {errors.startDate && <span className="field-error">{errors.startDate}</span>}
            </label>
            <label>
              Due date
              <input type="date" value={form.dueDate} disabled={busy} onChange={set("dueDate")} aria-invalid={Boolean(errors.dueDate)} />
              {errors.dueDate && <span className="field-error">{errors.dueDate}</span>}
            </label>
          </div>
          <p className="muted small" style={{ marginTop: -6 }}>
            Changing the due date moves the task on the calendar and recalculates an automatic priority.
          </p>

          <div className="dc-row">
            <label>
              Priority
              <select value={form.priority} disabled={busy} onChange={set("priority")}>
                {PRIORITY_CHOICES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </label>
            <label>
              Status
              <select value={form.status} disabled={busy} onChange={set("status")}>
                {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>

          <div className="dc-row">
            <label>
              Category
              <select value={form.category} disabled={busy} onChange={set("category")}>
                {TASK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>
              Reminder
              <select value={form.reminder} disabled={busy} onChange={set("reminder")}>
                {REMINDERS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </label>
          </div>
          <p className="muted small" style={{ marginTop: -6 }}>
            Reminders are saved, but notifications aren't sent yet. Due: {formatShortDate(task.dueDate)}.
          </p>

          <div className="dc-savebar">
            <button className="btn secondary" disabled={!dirty || busy} onClick={() => { setForm(toForm(task)); setErrors({}); setError(""); }}>
              Discard
            </button>
            <button className="btn primary" disabled={!dirty || busy} onClick={handleSave}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>

          {/* ---------- Subtasks ---------- */}
          <div className="dc-subtasks">
            <div className="dc-subhead">
              <strong>Subtasks</strong>
              <span className="muted small">
                {subtasks.length ? `${doneCount} of ${subtasks.length} done` : "None yet"}
              </span>
            </div>
            {subtasks.length > 0 && (
              <div className="dc-progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Subtask progress">
                <div className="dc-progress-bar" style={{ width: `${percent}%` }} />
              </div>
            )}
            {subError && <p className="field-error">{subError}</p>}

            {subtasks.map((s) => (
              <div key={s.id} className={`dc-subrow ${s.completed ? "done" : ""}`}>
                <input
                  type="checkbox"
                  checked={s.completed}
                  disabled={subBusy}
                  onChange={() => runSub(() => subtaskActions.toggle(s.id))}
                  aria-label={`Mark subtask "${s.title}" as ${s.completed ? "not done" : "done"}`}
                />
                {editingId === s.id ? (
                  <input
                    type="text"
                    autoFocus
                    value={editingText}
                    maxLength={200}
                    onChange={(e) => setEditingText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveSubtaskEdit(s.id);
                      if (e.key === "Escape") { e.stopPropagation(); setEditingId(null); setSubError(""); }
                    }}
                    onBlur={() => saveSubtaskEdit(s.id)}
                  />
                ) : (
                  <button className="dc-subtext" onClick={() => { setEditingId(s.id); setEditingText(s.title); setSubError(""); }} title="Click to edit">
                    {s.title}
                  </button>
                )}
                <button className="icon-btn" disabled={subBusy} aria-label={`Delete subtask ${s.title}`}
                  onClick={() => runSub(() => subtaskActions.remove(s.id))}>🗑️</button>
              </div>
            ))}

            <div className="dc-subadd">
              <input
                type="text"
                value={newSubtask}
                maxLength={200}
                disabled={subBusy}
                placeholder="Add a subtask and press Enter"
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addSubtask()}
              />
              <button className="btn secondary small" disabled={subBusy || !newSubtask.trim()} onClick={addSubtask}>Add</button>
            </div>
          </div>

          {/* ---------- Delete ---------- */}
          <div className="dc-danger">
            {confirmDelete ? (
              <>
                <span>Delete this task and its subtasks?</span>
                <button className="btn danger small" disabled={deleting} onClick={handleDelete}>{deleting ? "Deleting…" : "Yes, delete"}</button>
                <button className="btn secondary small" disabled={deleting} onClick={() => setConfirmDelete(false)}>Cancel</button>
              </>
            ) : (
              <button className="btn danger small" disabled={busy} onClick={() => setConfirmDelete(true)}>🗑️ Delete task</button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}