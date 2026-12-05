import { useState } from "react";
import StatCard from "../components/StatCard";
import UploadCenter from "../components/hub/UploadCenter";
import DocumentLibrary from "../components/hub/DocumentLibrary";
import DocumentPreview from "../components/hub/DocumentPreview";
import { DOCUMENT_STATUS } from "../services/documentService";
import { formatFileSize } from "../utils/helpers";
import { useNavigate } from "react-router-dom";

export default function DocumentHub({
  documents, 
  loading, 
  error, 
  onReload, 
  onUpload, 
  onDelete, 
  onChangeCategory,
  onAnalyze,
}) {
  const [previewId, setPreviewId] = useState(null);
  const [notice, setNotice] = useState("");

  // Every summary number is calculated from the user's real documents
  const analysedCount = documents.filter((d) => d.status === DOCUMENT_STATUS.ANALYSED).length;
  const totalBytes = documents.reduce((sum, d) => sum + d.size, 0);
  const show = (value) => (loading ? "…" : value);
  const navigate = useNavigate();

  // Look the document up by id so the preview always shows the latest data
  const previewDoc = documents.find((d) => d.id === previewId) || null;

  // Runs an action and shows any error in a banner instead of crashing
  async function safely(action) {
    setNotice("");
    try {
      await action();
    } catch (err) {
      setNotice(err.message);
    }
  }

  return (
    <div>
      <div className="hub-hero">
        <h1>Document Hub</h1>
        <p>Upload, organise and preview all your academic documents in one place.</p>
      </div>

      <div className="grid stats hub-stats">
        <StatCard icon="📄" label="Total documents" value={show(documents.length)} color="blue" />
        <StatCard icon="✨" label="AI analysed" value={show(analysedCount)} color="purple" />
        <StatCard icon="💾" label="Storage used" value={show(formatFileSize(totalBytes))} color="green" />
      </div>

      {notice && (
        <div className="banner error">
          <span>{notice}</span>
          <button onClick={() => setNotice("")}>Dismiss</button>
        </div>
      )}

      <div className="hub-section">
        <UploadCenter onUpload={onUpload} />
      </div>

      <div className="hub-section">
        <DocumentLibrary
            documents={documents}
            loading={loading}
            error={error}
            onReload={onReload}
            onView={(doc) => setPreviewId(doc.id)}
            onDelete={(doc) => safely(() => onDelete(doc))}
            onChangeCategory={(doc, category) =>
                safely(() => onChangeCategory(doc, category))
            }
            onAnalyze={(doc) => navigate(`/analysis/${doc.id}`, { state: { startAnalysis: true }})}
        />
      </div>

      {previewDoc && (
        <DocumentPreview
          doc={previewDoc}
          onClose={() => setPreviewId(null)}
          onChangeCategory={(doc, category) => safely(() => onChangeCategory(doc, category))}
        />
      )}
    </div>
  );
}