import { useState, useRef } from "react";
import { Link } from "react-router-dom"; // CHANGED (was useNavigate)
import { formatFileSize } from "../utils/helpers";
import { CATEGORIES } from "../constants/categories"; // CHANGED
import { validateFile } from "../services/documentService"; // CHANGED (one place for the 20 MB rule)

export default function UploadDocument({ onAddDocument }) {
  const [file, setFile] = useState(null);
  const [type, setType] = useState(CATEGORIES[0]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(""); // CHANGED
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);
  // CHANGED: course state removed (your table has no course column)

  function chooseFile(selected) {
    if (!selected) return;
    const problem = validateFile(selected); // CHANGED: PDF only, max 20 MB
    if (problem) {
      setError(problem);
      setFile(null);
      return;
    }
    setError("");
    setSuccess("");
    setFile(selected);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    chooseFile(e.dataTransfer.files[0]);
  }

  // CHANGED: stays on the page and shows a success message
  async function handleSubmit() {
    setUploading(true);
    setError("");
    setSuccess("");
    try {
      await onAddDocument(file, { type });
      setSuccess(`"${file.name}" was uploaded successfully.`);
      setFile(null);
    } catch (err) {
      setError(err.message || "Something went wrong while uploading. Please try again.");
    } finally {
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
          <span className="muted">or click to browse (max 20 MB)</span>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            hidden
            onChange={(e) => {
              chooseFile(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </div>

        {error && <p className="error">{error}</p>}

        {/* CHANGED: success message with a link to the list */}
        {success && (
          <div className="success-box">
            ✓ {success} <Link to="/documents">View My Documents</Link>
          </div>
        )}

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
            Document category
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {/* CHANGED: Course field removed */}
        </div>

        <button
          className="btn primary"
          disabled={!file || uploading}
          onClick={handleSubmit}
        >
          {uploading ? "Uploading…" : "Upload document"}
        </button>
        <p className="muted small">
          Your document is uploaded to your private storage. Only you can access it.
          It isn't read by AI yet.
        </p>
      </div>
    </div>
  );
}