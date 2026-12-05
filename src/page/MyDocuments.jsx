import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import DocumentCard from "../components/DocumentCard";
import EmptyState from "../components/EmptyState";
import TaskPreviewModal from "../components/TaskPreviewModal"; // CHANGED
import { canViewAnalysis, canExtractTasks } from "../utils/analysisParser"; // CHANGED

// CHANGED: two new props, tasks and onAddTasks
export default function MyDocuments({ documents, tasks = [], onAddTasks, onDeleteDocument }) {
  const [search, setSearch] = useState("");
  const [extractDoc, setExtractDoc] = useState(null); // CHANGED: the document being turned into tasks
  const navigate = useNavigate();

  const filtered = documents.filter((d) =>
    `${d.name} ${d.course} ${d.type}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="section-head">
        <div>
          <h1>My Documents</h1>
          <p className="muted">{documents.length} document(s)</p>
        </div>
        <Link to="/upload" className="btn primary">
          + Upload
        </Link>
      </div>

      {documents.length === 0 ? (
        <div className="card" style={{ marginTop: 16 }}>
          <EmptyState
            icon="📄"
            title="No documents yet."
            message="Upload your first academic document to get started."
          >
            <Link to="/upload" className="btn primary">
              Upload a document
            </Link>
          </EmptyState>
        </div>
      ) : (
        <>
          <input
            className="search"
            type="search"
            placeholder="Search by name, course or type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="stack">
            {filtered.length === 0 && (
              <div className="card empty">No documents match your search.</div>
            )}
            {filtered.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                onDelete={onDeleteDocument}
                onViewAnalysis={
                  canViewAnalysis(doc) ? () => navigate(`/analysis/${doc.id}`) : undefined
                }
                // CHANGED: enabled only for successfully analysed documents
                onExtractTasks={canExtractTasks(doc) ? () => setExtractDoc(doc) : undefined}
              />
            ))}
          </div>
        </>
      )}

      {/* CHANGED: the review window */}
      {extractDoc && (
        <TaskPreviewModal
          doc={extractDoc}
          existingTasks={tasks}
          onSave={onAddTasks}
          onClose={() => setExtractDoc(null)}
        />
      )}
    </div>
  );
}