import { useRef, useState } from "react";
import { CATEGORIES, DEFAULT_CATEGORY } from "../../constants/categories";
import { validateFile } from "../../services/documentService";
import { formatFileSize } from "../../utils/helpers";

let nextId = 1; // simple id for each queued file

export default function UploadCenter({ onUpload }) {
  // Each item: { id, file, category, status, progress, error }
  // status: "queued" | "invalid" | "uploading" | "success" | "error"
  const [items, setItems] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  const patch = (id, changes) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...changes } : it)));

  function addFiles(fileList) {
    const added = Array.from(fileList).map((file) => {
      const problem = validateFile(file);
      return {
        id: nextId++,
        file,
        category: DEFAULT_CATEGORY,
        status: problem ? "invalid" : "queued",
        progress: 0,
        error: problem,
      };
    });
    setItems((prev) => [...prev, ...added]);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }

  async function uploadAll() {
    setBusy(true);
    const pending = items.filter((it) => it.status === "queued" || it.status === "error");
    for (const item of pending) {
      patch(item.id, { status: "uploading", progress: 0, error: "" });
      try {
        await onUpload(item.file, { category: item.category, course: "" }, (p) =>
          patch(item.id, { progress: p })
        );
        patch(item.id, { status: "success", progress: 100 });
      } catch (err) {
        patch(item.id, { status: "error", error: err.message });
      }
    }
    setBusy(false);
  }

  const removeItem = (id) => setItems((prev) => prev.filter((it) => it.id !== id));
  const clearFinished = () => setItems((prev) => prev.filter((it) => it.status !== "success"));
  const pendingCount = items.filter((it) => it.status === "queued" || it.status === "error").length;
  const hasFinished = items.some((it) => it.status === "success");

  return (
    <section className="card upload-center">
      <div className="section-head">
        <h2>Upload documents</h2>
        <span className="muted">PDF only · max 10 MB each</span>
      </div>

      <div
        className={`dropzone ${dragging ? "dragging" : ""}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <div className="drop-icon">📤</div>
        <strong>Drag & drop PDFs here</strong>
        <span className="muted">You can select several files at once</span>
        <button type="button" className="btn primary" style={{ justifySelf: "center", marginTop: 8 }}>
          Browse files
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          hidden
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = ""; // lets the same file be chosen again later
          }}
        />
      </div>

      {items.length > 0 && (
        <div className="queue">
          {items.map((item) => {
            const locked = item.status === "uploading" || item.status === "success";
            return (
              <div key={item.id} className={`queue-item ${item.status}`}>
                <span className="doc-icon">📄</span>
                <div className="queue-meta">
                  <div className="queue-name" title={item.file.name}>{item.file.name}</div>
                  <div className="muted">
                    {formatFileSize(item.file.size)} ·{" "}
                    {item.file.type === "application/pdf" ? "PDF" : item.file.type || "Unknown type"}
                  </div>

                  {item.status === "uploading" && (
                    <>
                      <div className="progress indeterminate" role="progressbar" aria-label="Uploading">
                        <div className="progress-bar" />
                      </div>
                      <div className="muted small" style={{ marginTop: 4 }}>Uploading…</div>
                    </>
                  )}
                  {item.status === "success" && <div className="queue-ok">✓ Uploaded successfully</div>}
                  {(item.status === "error" || item.status === "invalid") && (
                    <div className="queue-error">
                      {item.status === "error" ? "Upload failed: " : ""}{item.error}
                    </div>
                  )}
                </div>

                {item.status !== "invalid" && (
                  <select
                    value={item.category}
                    disabled={locked || busy}
                    onChange={(e) => patch(item.id, { category: e.target.value })}
                    aria-label="Document category"
                  >
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                )}

                <button
                  className="icon-btn"
                  onClick={() => removeItem(item.id)}
                  disabled={item.status === "uploading"}
                  aria-label={`Remove ${item.file.name} from the list`}
                  title="Remove from list"
                >
                  ✕
                </button>
              </div>
            );
          })}

          <div className="queue-footer">
            <span className="muted">{pendingCount} file(s) ready to upload</span>
            <div style={{ display: "flex", gap: 8 }}>
              {hasFinished && (
                <button className="btn secondary" onClick={clearFinished} disabled={busy}>
                  Clear finished
                </button>
              )}
              <button className="btn primary" onClick={uploadAll} disabled={busy || pendingCount === 0}>
                {busy ? "Uploading…" : `Upload ${pendingCount || ""} file${pendingCount === 1 ? "" : "s"}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}