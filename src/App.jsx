import { useState } from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import UploadDocument from "./pages/UploadDocument";
import MyDocuments from "./pages/MyDocuments";
import MyTasks from "./pages/MyTasks";
import { uploadDocument } from "./services/documentService";

export default function App() {
  // Both lists start EMPTY. Nothing is pre-filled.
  // LATER: load these from Supabase for the logged-in user.
  const [tasks, setTasks] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleTask = (id) =>
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );

  const deleteTask = (id) => setTasks((prev) => prev.filter((t) => t.id !== id));

  // The upload page passes the real File object plus the type and course.
  const addDocument = async (file, details) => {
    const doc = await uploadDocument(file, details);
    setDocuments((prev) => [doc, ...prev]);
  };

  // Removing a document also removes tasks that came from it
  const deleteDocument = (id) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    setTasks((prev) => prev.filter((t) => t.documentId !== id));
  };

  return (
    <div className="app">
      <Sidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">☰</button>
          <span className="brand-mobile">🎓 LifeAdmin AI</span>
        </header>

        <main className="content">
          <Routes>
            <Route path="/" element={<Dashboard tasks={tasks} documents={documents} onToggleTask={toggleTask} />} />
            <Route path="/upload" element={<UploadDocument onAddDocument={addDocument} />} />
            <Route path="/documents" element={<MyDocuments documents={documents} onDeleteDocument={deleteDocument} />} />
            <Route path="/tasks" element={<MyTasks tasks={tasks} onToggleTask={toggleTask} onDeleteTask={deleteTask} />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}