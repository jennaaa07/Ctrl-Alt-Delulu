import { useEffect, useRef, useState } from "react";
import "../tasks.css";

const normalise = (title) => title.trim().toLowerCase();

// task: the task being edited
// siblingTitles: titles (lower-case) of the OTHER tasks of the same document
// onSave(id, changes): saves to Supabase, rejects with an Error if it fails
export default function TaskEditModal({ task, siblingTitles, onSave, onClose }) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || "");
  const [deadline, setDeadline] = useState(task.dueDate || ""); // "YYYY-MM-DD" or ""
  const [titleError, setTitleError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const titleRef = useRef(null);

  // Put the cursor in the title box when the window opens
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  // Escape closes the window (not while saving). Also stops the page behind from scrolling.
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

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser reloading the page
    if (saving) return; // ignore a second click while saving
    setError("");

    // ---- Validate ----
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleError("Please enter a task title.");
      titleRef.current?.focus();
      return;
    }
    if (trimmed.length > 200) {
      setTitleError("The title must be 200 characters or fewer.");
      return;
    }
    if (siblingTitles.has(normalise(trimmed))) {
      setTitleError("Another task for this document already has this title.");
      return;
    }
    if (description.trim().length > 2000) {
      setError("The description must be 2000 characters or fewer.");
      return;
    }
    setTitleError("");

    // ---- Send ONLY what actually changed ----
    const changes = {};
    if (trimmed !== task.title) changes.title = trimmed;
    if (description.trim() !== (task.description || "")) changes.description = description.trim();
    if (deadline !== (task.dueDate || "")) changes.deadline = deadline || null; // null = not specified

    if (Object.keys(changes).length === 0) {
      onClose(); // nothing changed, nothing to save
      return;
    }

    setSaving(true);
    try {
      await onSave(task.id, changes);
      onClose(); // success: the list has already been refreshed by the hook
    } catch (err) {
      setError(err.message || "Could not save your changes. Please try again.");
      setSaving(false); // stay open so the user keeps what they typed
    }
  }

  return (
    <div className="tp-overlay" onClick={() => !saving && onClose()}>
      <form
        className="tp-modal"
        onSubmit={handleSubmit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-label="Edit task"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tp-head">
          <h2>Edit task</h2>
          {task.documentName && <p className="muted">📄 {task.documentName}</p>}
        </div>

        <div className="tp-body">
          {error && (
            <div className="banner error" role="alert" style={{ marginTop: 0 }}>
              <span>{error}</span>
            </div>
          )}

          <label>
            Task title *
            <input
              ref={titleRef}
              type="text"
              value={title}
              maxLength={200}
              disabled={saving}
              onChange={(e) => {
                setTitle(e.target.value);
                setTitleError("");
              }}
              aria-invalid={Boolean(titleError)}
            />
            {titleError && <span className="field-error">{titleError}</span>}
          </label>

          <label>
            Description
            <textarea
              className="te-textarea"
              rows={4}
              value={description}
              maxLength={2000}
              disabled={saving}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional"
            />
          </label>

          <label>
            Deadline
            <input
              type="date"
              value={deadline}
              disabled={saving}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </label>
          <div className="te-hint">
            {deadline ? (
              <button type="button" className="tp-link" onClick={() => setDeadline("")} disabled={saving}>
                Clear deadline
              </button>
            ) : (
              <span className="muted small">Deadline: Not specified</span>
            )}
          </div>
        </div>

        <div className="tp-foot">
          <span />
          <div className="tp-foot-actions">
            <button type="button" className="btn secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}