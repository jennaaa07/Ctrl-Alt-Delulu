import { formatDate, formatFileSize } from "../utils/helpers";
import { STATUS_LABELS } from "../services/documentService";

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
        <div className="status-row">
          <span className="badge status">{STATUS_LABELS[doc.status] || doc.status}</span>
        </div>
      </div>
      <div className="doc-actions">
        <button className="btn secondary" disabled title="AI extraction is not available yet">
          Extract tasks (coming soon)
        </button>
        <button className="btn danger" onClick={() => onDelete(doc.id)}>Remove</button>
      </div>
    </div>
  );
}