import { useEffect, useState } from "react";
import { CATEGORIES, categoryClass } from "../../constants/categories";
import { DOCUMENT_STATUS, STATUS_LABELS, getPreviewUrl } from "../../services/documentService";
import { formatFileSize } from "../../utils/helpers";

export default function DocumentPreview({ doc, onClose, onChangeCategory }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Ask Supabase for a temporary private link to the PDF
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getPreviewUrl(doc.storagePath)
      .then((signedUrl) => !cancelled && setUrl(signedUrl))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [doc.storagePath]);

  // Close with the Escape key and stop the page behind from scrolling
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const uploaded = new Date(doc.uploadedAt).toLocaleString("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={doc.name} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 title={doc.name}>{doc.name}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close preview">✕</button>
        </div>

        <div className="modal-body">
          <div className="preview-pane">
            {loading && <p className="muted">Loading preview…</p>}
            {error && <p className="error">{error}</p>}
            {url && <iframe src={url} title={`Preview of ${doc.name}`} />}
          </div>

          <div className="info-pane">
            <h3>Document information</h3>
            <dl className="info-list">
              <div><dt>Category</dt>
                <dd>
                  <select
                    className={`cat-select ${categoryClass(doc.category)}`}
                    value={doc.category}
                    onChange={(e) => onChangeCategory(doc, e.target.value)}
                  >
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </dd>
              </div>
              <div><dt>Uploaded</dt><dd>{uploaded}</dd></div>
              <div><dt>Size</dt><dd>{formatFileSize(doc.size)}</dd></div>
              <div><dt>File type</dt><dd>PDF</dd></div>
              <div><dt>AI status</dt>
                <dd><span className={`badge ${doc.status}`}>{STATUS_LABELS[doc.status] || doc.status}</span></dd>
              </div>
            </dl>

            <h3>AI analysis</h3>
            <div className="analysis-box">
              {doc.status === DOCUMENT_STATUS.NOT_ANALYSED ? (
                <>
                  <strong>Not analysed yet.</strong>
                  <p className="muted" style={{ marginTop: 4 }}>
                    AI analysis hasn't been run on this document. Results will appear here once that feature is available.
                  </p>
                </>
              ) : (
                <p className="muted">
                  Status: {STATUS_LABELS[doc.status] || doc.status}. Viewing analysis results isn't built yet.
                </p>
              )}
            </div>

            {url && (
              <a className="btn primary" href={url} target="_blank" rel="noopener noreferrer">
                Open in new tab
              </a>
            )}
            <p className="muted small">
              If the preview is blank (common on some phones), use "Open in new tab". The link expires after 10 minutes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}