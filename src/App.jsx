import { useMemo, useState } from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./page/Dashboard";
import DocumentHub from "./page/DocumentHub";
import UploadDocument from "./page/UploadDocument";
import MyDocuments from "./page/MyDocuments";
import MyTasks from "./page/MyTasks";
import AnalysisResult from "./page/AnalysisResult";
import { useAuth } from "./context/AuthContext";
import useDocuments from "./hooks/useDocuments";
import useTasks from "./hooks/useTasks"; // CHANGED
import DeadlineCalendar from "./page/DeadlineCalendar"; // CHANGED
import GroupCollaboration from "./page/GroupCollaboration"; // CHANGED
import GroupWorkspace from "./page/GroupWorkspace"; // CHANGED
import useInvitationCount from "./hooks/useInvitationCount"; // CHANGED

export default function App() {
  const { user, signOut } = useAuth();
  const docs = useDocuments(user?.id);
  const taskStore = useTasks(user?.id); // CHANGED: tasks now live in Supabase
  const [menuOpen, setMenuOpen] = useState(false);
  const invites = useInvitationCount(user?.id); // CHANGED

  // CHANGED: attach each task's document name so pages can show which assignment it belongs to
  const tasks = useMemo(() => {
    const names = new Map(docs.documents.map((d) => [d.id, d.name]));
    return taskStore.tasks.map((t) => ({ ...t, documentName: names.get(t.documentId) || "" }));
  }, [taskStore.tasks, docs.documents]);

  // Deleting a document also deletes its tasks in the database (ON DELETE CASCADE)
  const removeDocument = async (doc) => {
    await docs.removeDocument(doc);
    taskStore.dropDocumentTasks(doc.id); // CHANGED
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
        badges={{ "/collaboration": invites.count}}
      />

      <div className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">☰</button>
          <span className="brand-mobile">🎓 LifeAdmin AI</span>
        </header>

        <main className="content">
          <Routes>
            <Route
              path="/"
              element={<Dashboard tasks={tasks} documents={docs.documents} onToggleTask={taskStore.toggleTask} />}
            />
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
                />
              }
            />
            <Route path="/upload" element={<UploadDocument onAddDocument={addDocumentLegacy} />} />
            <Route
              path="/documents"
              element={
                <MyDocuments
                  documents={docs.documents}
                  tasks={tasks} /* CHANGED */
                  onAddTasks={taskStore.addTasks} /* CHANGED */
                  onDeleteDocument={deleteDocumentLegacy}
                />
              }
            />
            <Route
              path="/tasks"
              element={
                <MyTasks
                  tasks={tasks}
                  loading={taskStore.loading} /* CHANGED */
                  error={taskStore.error} /* CHANGED */
                  onClearError={taskStore.clearError} /* CHANGED */
                  onToggleTask={taskStore.toggleTask}
                  onDeleteTask={taskStore.deleteTask}
                  onEditTask={taskStore.editTask}
                  onChangePriority={taskStore.changePriority}
                  pendingPriority={taskStore.pendingPriority}
                />
              }
            />
            <Route path="/analysis/:documentId" element={<AnalysisResult onAnalysed={docs.reload} />} />
            
            <Route
              path="/calendar"
              element={
                <DeadlineCalendar
                  tasks={tasks}
                  loading={taskStore.loading}
                  error={taskStore.error}
                  onClearError={taskStore.clearError}
                  onCreateTask={taskStore.createTask}
                  onUpdateTask={taskStore.updateTaskDetails}
                  onToggleTask={taskStore.toggleTask}
                  onRemoveTask={taskStore.removeTask}
                />
              }
            />

            <Route
              path="/collaboration"
              element={<GroupCollaboration documents={docs.documents} onInvitationsChanged={invites.refresh} />}
            />
            <Route 
              path="/collaboration/:groupId" 
              element={<GroupWorkspace />} 
            />
          
          </Routes>
        </main>
      </div>
    </div>
  );
}