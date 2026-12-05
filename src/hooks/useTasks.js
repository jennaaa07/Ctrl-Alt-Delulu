import { useCallback, useEffect, useState } from "react";
import * as taskService from "../services/taskService";

export default function useTasks(userId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load this user's tasks from Supabase (also runs again after a refresh)
  const reload = useCallback(async () => {
    if (!userId) {
      setTasks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setTasks(await taskService.listTasks());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Used by the preview modal. Throws on failure so the modal can show the message.
  async function addTasks(documentId, drafts) {
    const { added, skipped } = await taskService.saveTasks(documentId, drafts);
    setTasks((prev) => [...added, ...prev]);
    return { added: added.length, skipped };
  }

  // Pending <-> completed. The checkbox changes instantly, and is undone if saving fails.
  async function toggleTask(id) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const nextStatus = task.completed ? "pending" : "completed";
    const apply = (status) =>
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status, completed: status === "completed" } : t))
      );

    apply(nextStatus);
    try {
      await taskService.updateTaskStatus(id, nextStatus);
    } catch (err) {
      apply(task.status);
      setError(err.message);
    }
  }

  async function deleteTask(id) {
    try {
      await taskService.deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  // After a document is deleted, the database removes its tasks. This updates the screen.
  const dropDocumentTasks = (documentId) =>
    setTasks((prev) => prev.filter((t) => t.documentId !== documentId));

  const clearError = () => setError("");

  return { tasks, loading, error, clearError, reload, addTasks, toggleTask, deleteTask, dropDocumentTasks };
}