import { useState } from "react";
import { Link } from "react-router-dom";
import DocumentCard from "../components/DocumentCard";

export default function MyDocuments({ documents, onDeleteDocument }) {
  const [search, setSearch] = useState("");

  // Keep only documents whose name, course or type contains the search text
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

      <input
        className="search"
        type="search"
        placeholder="Search by name, course or type..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="stack">
        {filtered.length === 0 && (
          <div className="card empty">No documents found.</div>
        )}
        {filtered.map((doc) => (
          <DocumentCard key={doc.id} doc={doc} onDelete={onDeleteDocument} />
        ))}
      </div>
    </div>
  );
}