import { formatDate, formatFileSize } from "../utils/helpers";

export default function DocumentCard({ doc, onDelete }) {
  return (
    <div className="card doc-card">
      <div className="doc-icon">📄</div>
      <div className="doc-info">
        <div className="task-title">{doc.name}</div>
        <div className="muted">
          {doc.type} · {doc.course || "No course"} · {formatFileSize(doc.size)}
        </div>
        <div className="muted">Uploaded {formatDate(doc.uploadedAt)}</div>
      </div>
      <div className="doc-actions">
        <button className="btn secondary" disabled title="AI extraction comes in a later step">
          Extract tasks (soon)
        </button>
        <button className="btn danger" onClick={() => onDelete(doc.id)}>Remove</button>
      </div>
    </div>
  );
}