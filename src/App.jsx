import { useState } from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./page/Dashboard";
import UploadDocument from "./page/UploadDocument";
import MyDocuments from "./page/MyDocuments";
import MyTasks from "./page/MyTasks";
import { sampleDocuments, sampleTasks } from "./data/sampleData";
import { daysFromNow } from "./utils/helpers";

export default function App() {
  const [tasks, setTasks] = useState(sampleTasks);
  const [documents, setDocuments] = useState(sampleDocuments);
  const [menuOpen, setMenuOpen] = useState(false);

  // Handlers: each creates a NEW array (React needs new arrays to re-render)
  const toggleTask = (id) =>
    setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));

  const addTask = (task) =>
    setTasks([{ id: Date.now(), completed: false, ...task }, ...tasks]);

  const deleteTask = (id) => setTasks(tasks.filter((t) => t.id !== id));

  const addDocument = (doc) =>
    setDocuments([{ id: Date.now(), uploadedAt: daysFromNow(0), ...doc }, ...documents]);

  const deleteDocument = (id) => setDocuments(documents.filter((d) => d.id !== id));

  return (
    <div className="app">
      <Sidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">☰</button>
          <span className="brand-mobile">🎓 TaskLulu AI</span>
        </header>

        <main className="content">
          <Routes>
            <Route path="/" element={<Dashboard tasks={tasks} documents={documents} onToggleTask={toggleTask} />} />
            <Route path="/upload" element={<UploadDocument onAddDocument={addDocument} />} />
            <Route path="/documents" element={<MyDocuments documents={documents} onDeleteDocument={deleteDocument} />} />
            <Route path="/tasks" element={<MyTasks tasks={tasks} onToggleTask={toggleTask} onAddTask={addTask} onDeleteTask={deleteTask} />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}