import { formatDate, formatFileSize } from "../utils/helpers";
import { STATUS_LABELS } from "../services/documentService";

export default function DocumentCard({ doc, onDelete, onViewAnalysis, onExtractTasks }) {
  return (
    <div className="card doc-card">
      <div className="doc-icon">📄</div>
      <div className="doc-info">
        <div className="task-title">{doc.name}</div>
        <div className="muted">
          {doc.type} · {formatFileSize(doc.size)}
        </div>
        <div className="muted">Uploaded {formatDate(doc.uploadedAt)}</div>
        <div className="status-row">
          <span className="badge status">{STATUS_LABELS[doc.status] || doc.status}</span>
        </div>
      </div>
      <div className="doc-actions">
        <button className="btn primary" onClick={onViewAnalysis}>
          View Analysis
        </button>
        <button
          className="btn secondary"
          onClick={onExtractTasks}
          disabled={!onExtractTasks}
          title={onExtractTasks ? "Turn this analysis into tasks" : "Analyse this document first"}
        >
          Extract tasks
        </button>
        <button className="btn danger" onClick={() => onDelete(doc.id)}>Remove</button>
      </div>
    </div>
  );
}