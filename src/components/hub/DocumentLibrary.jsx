import { useMemo, useState } from "react";
import EmptyState from "../EmptyState";
import { CATEGORIES, categoryClass } from "../../constants/categories";
import { STATUS_LABELS } from "../../services/documentService";
import { formatDate, formatFileSize } from "../../utils/helpers";

const SORTS = {
  newest: (a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt),
  oldest: (a, b) => new Date(a.uploadedAt) - new Date(b.uploadedAt),
  "name-asc": (a, b) => a.name.localeCompare(b.name),
  "name-desc": (a, b) => b.name.localeCompare(a.name),
};

export default function DocumentLibrary({
  documents,
  loading,
  error,
  onReload,
  onView,
  onDelete,
  onChangeCategory,
  onAnalyze,
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");
  const [confirmId, setConfirmId] = useState(null); // row asking "Delete?"
  const [busyId, setBusyId] = useState(null);

  const visible = useMemo(() => {
    const text = search.trim().toLowerCase();
    return documents
      .filter((d) => category === "All" || d.category === category)
      .filter((d) => !text || d.name.toLowerCase().includes(text))
      .sort(SORTS[sort]);
  }, [documents, search, category, sort]);

  const countFor = (c) => documents.filter((d) => d.category === c).length;

  async function runAnalysis(doc) {
    setBusyId(doc.id);

    try {
      await onAnalyze(doc);
    } finally {
      setBusyId(null);
    }
  }

  function clearFilters() {
    setSearch("");
    setCategory("All");
  }

  let body;
  if (loading) {
    body = <p className="muted">Loading your documents…</p>;
  } else if (error) {
    body = (
      <div className="banner error">
        <span>{error}</span>
        <button onClick={onReload}>Try again</button>
      </div>
    );
  } else if (documents.length === 0) {
    body = (
      <EmptyState
        icon="🗂️"
        title="No documents yet."
        message="Upload your first academic document to get started."
      />
    );
  } else {
    body = (
      <>
        <div className="lib-toolbar">
          <input
            className="search"
            type="search"
            placeholder="Search by document name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort documents">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
          </select>
        </div>

        <div className="chips">
          {["All", ...CATEGORIES].map((c) => (
            <button
              key={c}
              className={`chip ${category === c ? "active" : ""}`}
              onClick={() => setCategory(c)}
            >
              {c}
              <small>{c === "All" ? documents.length : countFor(c)}</small>
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <EmptyState icon="🔍" title="No documents match your filters.">
            <button className="btn secondary" onClick={clearFilters}>Clear filters</button>
          </EmptyState>
        ) : (
          <div className="lib-grid">
            <div className="lib-head">
              <span>Document</span><span>Category</span><span>Uploaded</span>
              <span>Size</span><span>AI status</span><span />
            </div>

            {visible.map((doc) => (
              <div key={doc.id} className="lib-row">
                <div className="lib-name">
                  <span>📄</span>
                  <span title={doc.name}>{doc.name}</span>
                </div>

                <select
                  className={`cat-select ${categoryClass(doc.category)}`}
                  value={doc.category}
                  onChange={(e) => onChangeCategory(doc, e.target.value)}
                  aria-label={`Category for ${doc.name}`}
                >
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>

                <span className="muted">{formatDate(doc.uploadedAt)}</span>
                <span className="muted">{formatFileSize(doc.size)}</span>
                <span><span className={`badge ${doc.status}`}>{STATUS_LABELS[doc.status] || doc.status}</span></span>

                <div className="lib-actions">
                  {confirmId === doc.id ? (
                    <>
                      <button className="btn danger small" disabled={busyId === doc.id} onClick={() => confirmDelete(doc)}>
                        {busyId === doc.id ? "Deleting…" : "Yes, delete"}
                      </button>
                      <button className="btn secondary small" disabled={busyId === doc.id} onClick={() => setConfirmId(null)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
  className="btn secondary small"
  onClick={() => onView(doc)}
>
  View
</button>

<button
  className="btn primary small"
  disabled={busyId === doc.id || doc.status === "processing"}
  onClick={() => runAnalysis(doc)}
>
  {busyId === doc.id
    ? "Analysing…"
    : doc.status === "analysed"
      ? "Re-analyse"
      : "Analyse"}
</button>

<button
  className="btn danger small"
  onClick={() => setConfirmId(doc.id)}
>
  Delete
</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <section className="card">
      <div className="section-head">
        <h2>My Document Library</h2>
        {!loading && !error && documents.length > 0 && (
          <span className="muted">Showing {visible.length} of {documents.length}</span>
        )}
      </div>
      {body}
    </section>
  );
}