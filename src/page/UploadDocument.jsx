import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { formatFileSize } from "../utils/helpers";

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export default function UploadDocument({ onAddDocument }) {
  const [file, setFile] = useState(null);
  const [type, setType] = useState("Assignment Brief");
  const [course, setCourse] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  function chooseFile(selected) {
    if (!selected) return;
    if (selected.type !== "application/pdf") {
      setError("Only PDF files are supported.");
      setFile(null);
      return;
    }
    if (selected.size > MAX_SIZE) {
      setError("File is too large (max 10 MB).");
      setFile(null);
      return;
    }
    setError("");
    setFile(selected);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    chooseFile(e.dataTransfer.files[0]);
  }

  async function handleSubmit() {
    setUploading(true);
    setError("");
    try {
      await onAddDocument(file, { type, course: course.trim() });
      navigate("/documents");
    } catch (err) {
      // Later, real network or storage errors will show up here too
      setError("Something went wrong while adding the document. Please try again.");
      setUploading(false);
    }
  }

  return (
    <div>
      <h1>Upload Document</h1>
      <p className="muted">
        Upload an assignment brief, course outline or announcement (PDF).
      </p>

      <div className="card">
        <div
          className={`dropzone ${dragging ? "dragging" : ""}`}
          onClick={() => inputRef.current.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div className="drop-icon">📤</div>
          <strong>Drag & drop your PDF here</strong>
          <span className="muted">or click to browse (max 10 MB)</span>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            hidden
            onChange={(e) => chooseFile(e.target.files[0])}
          />
        </div>

        {error && <p className="error">{error}</p>}

        {file && (
          <div className="selected-file">
            📄 <strong>{file.name}</strong>{" "}
            <span className="muted">({formatFileSize(file.size)})</span>
            <div className="status-row">
              <span className="muted">Status:</span>
              {uploading ? (
                <span className="badge uploading">Uploading…</span>
              ) : (
                <span className="badge ready">Ready to upload</span>
              )}
            </div>
          </div>
        )}

        <div className="form-row">
          <label>
            Document type
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option>Assignment Brief</option>
              <option>Course Outline</option>
              <option>Announcement</option>
              <option>Other</option>
            </select>
          </label>
          <label>
            Course (optional)
            <input
              type="text"
              placeholder="e.g. Database Systems"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
            />
          </label>
        </div>

        <button
          className="btn primary"
          disabled={!file || uploading}
          onClick={handleSubmit}
        >
          {uploading ? "Uploading…" : "Add to My Documents"}
        </button>
        <p className="muted small">
          For now, your document is only kept in this browser tab. It isn't sent to a
          server and isn't read by AI. Refreshing the page clears it.
        </p>
      </div>
    </div>
  );
}