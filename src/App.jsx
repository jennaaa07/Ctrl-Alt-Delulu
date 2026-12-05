import { useState } from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./page/Dashboard";
import DocumentHub from "./page/DocumentHub";
import UploadDocument from "./page/UploadDocument";
import MyDocuments from "./page/MyDocuments";
import MyTasks from "./page/MyTasks";
import { useAuth } from "./context/AuthContext";
import useDocuments from "./hooks/useDocuments";

export default function App() {
  const { user, signOut } = useAuth();
  const docs = useDocuments(user?.id); // loads the signed-in user's documents
  const [tasks, setTasks] = useState([]); // tasks are not connected to Supabase yet
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleTask = (id) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  const deleteTask = (id) => setTasks((prev) => prev.filter((t) => t.id !== id));

  // Deleting a document also removes tasks that came from it. Throws on failure.
  const removeDocument = async (doc) => {
    await docs.removeDocument(doc);
    setTasks((prev) => prev.filter((t) => t.documentId !== doc.id));
  };

  // Adapters so the existing Upload Document and My Documents pages keep working
  const addDocumentLegacy = (file, details) =>
    docs.uploadDocument(file, { category: details.type, course: details.course });

  const deleteDocumentLegacy = async (id) => {
    const doc = docs.documents.find((d) => d.id === id);
    if (!doc) return;
    try {
      await removeDocument(doc);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="app">
      <Sidebar
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        userEmail={user?.email}
        onSignOut={signOut}
      />

      <div className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">☰</button>
          <span className="brand-mobile">🎓 LifeAdmin AI</span>
        </header>

        <main className="content">
          <Routes>
            <Route path="/" element={<Dashboard tasks={tasks} documents={docs.documents} onToggleTask={toggleTask} />} />
            <Route
              path="/hub"
              element={
                <DocumentHub
                  documents={docs.documents}
                  loading={docs.loading}
                  error={docs.error}
                  onReload={docs.reload}
                  onUpload={docs.uploadDocument}
                  onDelete={removeDocument}
                  onChangeCategory={docs.changeCategory}
                  onAnalyze={docs.analyzeDocument}
                />
              }
            />
            <Route path="/upload" element={<UploadDocument onAddDocument={addDocumentLegacy} />} />
            <Route path="/documents" element={<MyDocuments documents={docs.documents} onDeleteDocument={deleteDocumentLegacy} />} />
            <Route path="/tasks" element={<MyTasks tasks={tasks} onToggleTask={toggleTask} onDeleteTask={deleteTask} />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}