import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { extractTasksFromDocument } from "../services/taskService";
import { formatDate } from "../utils/helpers";
import { calculatePriority } from "../utils/priority"; 
import "../tasks.css";

const normalise = (title) => title.trim().toLowerCase();

export default function TaskPreviewModal({ doc, existingTasks, onSave, onClose }) {
  // phase: "loading" | "preview" | "empty" | "error" | "saving" | "done"
  const [phase, setPhase] = useState("loading");
  const [drafts, setDrafts] = useState([]);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const savingRef = useRef(false); // blocks a second click while saving

  // Titles that are already in My Tasks for THIS document
  const existingTitles = useMemo(
    () => new Set(existingTasks.filter((t) => t.documentId === doc.id).map((t) => normalise(t.title))),
    [existingTasks, doc.id]
  );

  // Ask the AI for suggestions when the modal opens (or when "Try again" is pressed)
  useEffect(() => {
    let ignore = false;
    setPhase("loading");
    setError("");

    extractTasksFromDocument(doc.id)
      .then((tasks) => {
        if (ignore) return;
        if (tasks.length === 0) {
          setPhase("empty");
          return;
        }
        setDrafts(
          tasks.map((t, i) => {
            const duplicate = existingTitles.has(normalise(t.title));
            return { ...t, priority: calculatePriority(t.deadline), key: i, duplicate, selected: !duplicate };
          })
        );
        setPhase("preview");
      })
      .catch((err) => {
        if (ignore) return;
        setError(err.message || "Could not generate tasks.");
        setPhase("error");
      });

    return () => {
      ignore = true;
    };
    // existingTitles is read once per run on purpose: we don't want to regenerate when it changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.id, attempt]);

  // Escape closes the window (but not while saving). Also stops the page behind from scrolling.
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && phase !== "saving" && onClose();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, phase]);

  const toggle = (key) =>
    setDrafts((prev) => prev.map((d) => (d.key === key && !d.duplicate ? { ...d, selected: !d.selected } : d)));
  const setAll = (selected) =>
    setDrafts((prev) => prev.map((d) => (d.duplicate ? d : { ...d, selected })));

  const selectedDrafts = drafts.filter((d) => d.selected);

  async function handleAdd() {
    if (savingRef.current || selectedDrafts.length === 0) return;
    savingRef.current = true;
    setSaveError("");
    setPhase("saving");
    try {
      const outcome = await onSave(doc.id, selectedDrafts);
      setResult(outcome);
      setPhase("done");
    } catch (err) {
      setSaveError(err.message || "Could not save the tasks.");
      setPhase("preview"); // keep the user's selection so they can try again
      savingRef.current = false;
    }
  }

  const busy = phase === "saving";

  return (
    <div className="tp-overlay" onClick={() => !busy && onClose()}>
      <div className="tp-modal" role="dialog" aria-modal="true" aria-label="Task preview" onClick={(e) => e.stopPropagation()}>
        <div className="tp-head">
          <h2>Extract tasks</h2>
          <p className="muted">{doc.name}</p>
        </div>

        <div className="tp-body">
          {phase === "loading" && (
            <div className="tp-center" role="status" aria-live="polite">
              <div className="tp-spinner" />
              <strong>Generating tasks from your analysis…</strong>
              <span className="muted small">Nothing is added until you confirm.</span>
            </div>
          )}

          {phase === "error" && (
            <div className="tp-center">
              <div style={{ fontSize: "2rem" }}>⚠️</div>
              <strong>Couldn't generate tasks</strong>
              <span className="error" style={{ margin: 0 }}>{error}</span>
              <button className="btn primary" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
            </div>
          )}

          {phase === "empty" && (
            <div className="tp-center">
              <div style={{ fontSize: "2rem" }}>🗒️</div>
              <strong>No tasks could be identified</strong>
              <span className="muted">The saved analysis doesn't contain enough actionable information.</span>
            </div>
          )}

          {(phase === "preview" || phase === "saving") && (
            <>
              {saveError && <div className="banner error"><span>{saveError}</span></div>}
              <div className="tp-tools">
                <span className="muted">Review the suggested tasks. Untick any you don't want. Priority is set from the deadline and can be changed later in My Tasks.</span>
                <span>
                  <button className="tp-link" onClick={() => setAll(true)} disabled={busy}>Select all</button>
                  <button className="tp-link" onClick={() => setAll(false)} disabled={busy}>Select none</button>
                </span>
              </div>

              {drafts.map((d) => (
                <label key={d.key} className={`tp-item ${d.selected ? "selected" : ""} ${d.duplicate ? "duplicate" : ""}`}>
                  <input
                    type="checkbox"
                    checked={d.selected}
                    disabled={d.duplicate || busy}
                    onChange={() => toggle(d.key)}
                  />
                  <div className="tp-main">
                    <div className="tp-title">{d.title}</div>
                    {d.description && <div className="tp-desc">{d.description}</div>}
                    <div className="tp-meta">
                      <span>📅 Deadline: <strong>{d.deadline ? formatDate(d.deadline) : "Not specified"}</strong></span>
                      <span className={`badge ${d.priority}`}>{d.priority[0].toUpperCase() + d.priority.slice(1)}</span>
                      {d.duplicate && <span className="tp-tag">Already in My Tasks</span>}
                    </div>
                  </div>
                </label>
              ))}
            </>
          )}

          {phase === "done" && result && (
            <div className="tp-success">
              <strong>✓ {result.added} task{result.added === 1 ? "" : "s"} added to My Tasks.</strong>
              {result.skipped > 0 && (
                <div>{result.skipped} duplicate{result.skipped === 1 ? " was" : "s were"} skipped.</div>
              )}
            </div>
          )}
        </div>

        <div className="tp-foot">
          {(phase === "preview" || phase === "saving") && (
            <>
              <span className="muted">{selectedDrafts.length} of {drafts.length} selected</span>
              <div className="tp-foot-actions">
                <button className="btn secondary" onClick={onClose} disabled={busy}>Cancel</button>
                <button className="btn primary" onClick={handleAdd} disabled={busy || selectedDrafts.length === 0}>
                  {busy ? "Adding…" : `Add to My Tasks (${selectedDrafts.length})`}
                </button>
              </div>
            </>
          )}
          {phase === "done" && (
            <>
              <span />
              <div className="tp-foot-actions">
                <button className="btn secondary" onClick={onClose}>Close</button>
                <Link to="/tasks" className="btn primary" onClick={onClose}>View My Tasks</Link>
              </div>
            </>
          )}
          {(phase === "loading" || phase === "error" || phase === "empty") && (
            <>
              <span />
              <div className="tp-foot-actions">
                <button className="btn secondary" onClick={onClose}>Cancel</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}