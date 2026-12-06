import { useEffect, useRef, useState } from "react";
import { TASK_CATEGORIES, TASK_STATUSES, REMINDERS, PRIORITY_CHOICES } from "../../constants/taskOptions";
import { validateTaskFields } from "../../utils/taskForm";
import "../../tasks.css";

const MAX_SUBTASKS = 20;

export default function TaskFormModal({ defaultDueDate, onSave, onClose }) {
  const [form, setForm] = useState({
    title: "", description: "", startDate: "", dueDate: defaultDueDate || "",
    priority: "auto", category: "University", status: "pending", reminder: "none", subtasks: [],
  });
  const [newSubtask, setNewSubtask] = useState("");
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const titleRef = useRef(null);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, saving]);

  function addSubtask() {
    const title = newSubtask.trim();
    if (!title) return;
    if (form.subtasks.length >= MAX_SUBTASKS) {
      setError(`You can add up to ${MAX_SUBTASKS} subtasks here.`);
      return;
    }
    setForm((f) => ({ ...f, subtasks: [...f.subtasks, title.slice(0, 200)] }));
    setNewSubtask("");
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;
    setError("");

    const found = validateTaskFields(form, { requireDue: true });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await onSave(form); // the page closes this window when saving worked
    } catch (err) {
      setError(err.message || "Could not save the task. Please try again.");
      setSaving(false);
    }
  }

  return (
    <div className="tp-overlay" onClick={() => !saving && onClose()}>
      <form className="tp-modal dc-form" onSubmit={handleSubmit} noValidate role="dialog" aria-modal="true" aria-label="Add task" onClick={(e) => e.stopPropagation()}>
        <div className="tp-head">
          <h2>Add task</h2>
        </div>

        <div className="tp-body">
          {error && <div className="banner error" role="alert" style={{ marginTop: 0 }}><span>{error}</span></div>}

          <label>
            Task name *
            <input ref={titleRef} type="text" value={form.title} maxLength={200} disabled={saving} onChange={set("title")} aria-invalid={Boolean(errors.title)} />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </label>

          <label>
            Description
            <textarea className="te-textarea" rows={3} value={form.description} maxLength={2000} disabled={saving} onChange={set("description")} placeholder="Optional" />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </label>

          <div className="dc-row">
            <label>
              Start date
              <input type="date" value={form.startDate} disabled={saving} onChange={set("startDate")} />
              {errors.startDate && <span className="field-error">{errors.startDate}</span>}
            </label>
            <label>
              Due date *
              <input type="date" value={form.dueDate} disabled={saving} onChange={set("dueDate")} aria-invalid={Boolean(errors.dueDate)} />
              {errors.dueDate && <span className="field-error">{errors.dueDate}</span>}
            </label>
          </div>

          <div className="dc-row">
            <label>
              Priority
              <select value={form.priority} disabled={saving} onChange={set("priority")}>
                {PRIORITY_CHOICES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </label>
            <label>
              Category
              <select value={form.category} disabled={saving} onChange={set("category")}>
                {TASK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>

          <div className="dc-row">
            <label>
              Status
              <select value={form.status} disabled={saving} onChange={set("status")}>
                {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
            <label>
              Reminder
              <select value={form.reminder} disabled={saving} onChange={set("reminder")}>
                {REMINDERS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </label>
          </div>
          <p className="muted small" style={{ marginTop: -6 }}>
            Reminders are saved with the task. Notifications aren't sent yet.
          </p>

          <div className="dc-subform">
            <strong>Subtasks</strong>
            {form.subtasks.map((title, i) => (
              <div key={i} className="dc-subrow">
                <span>☐ {title}</span>
                <button type="button" className="icon-btn" disabled={saving} aria-label={`Remove subtask ${title}`}
                  onClick={() => setForm((f) => ({ ...f, subtasks: f.subtasks.filter((_, n) => n !== i) }))}>✕</button>
              </div>
            ))}
            <div className="dc-subadd">
              <input
                type="text"
                value={newSubtask}
                maxLength={200}
                disabled={saving}
                placeholder="Add a subtask and press Enter"
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault(); // Enter adds the subtask, it doesn't submit the whole form
                    addSubtask();
                  }
                }}
              />
              <button type="button" className="btn secondary small" disabled={saving} onClick={addSubtask}>Add</button>
            </div>
          </div>
        </div>

        <div className="tp-foot">
          <span />
          <div className="tp-foot-actions">
            <button type="button" className="btn secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : "Save task"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}