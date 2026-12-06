import { useCallback, useEffect, useRef, useState } from "react";
import * as taskService from "../services/taskService";

// CHANGED: after loading, save any automatic priorities that are out of date
// (for example a task that is now due in 6 days is High). Manual priorities are never touched.
async function syncAutoPriorities(list) {
  const outdated = list.filter(
    (t) => !t.priorityIsManual && t.storedPriority !== t.priority.toLowerCase()
  );
  for (const priority of ["high", "medium", "low"]) {
    const ids = outdated.filter((t) => t.priority.toLowerCase() === priority).map((t) => t.id);
    try {
      await taskService.syncAutoPriority(priority, ids);
    } catch (err) {
      // Not shown to the user: the screen is already correct because priority is calculated on load
      console.warn("Could not save automatic priorities:", err.message);
    }
  }
}

export default function useTasks(userId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
    // CHANGED: { taskId: "high" } while that task's new priority is being saved
  const [pendingPriority, setPendingPriority] = useState({});
  const savingPriorityIds = useRef(new Set()); // instant guard against double taps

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
            const list = await taskService.listTasks();
      setTasks(list);
      syncAutoPriorities(list); // CHANGED: runs in the background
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

    // CHANGED: creates a task by hand. Throws on failure so the form can show the message.
  async function createTask(fields) {
    const task = await taskService.createTask(fields);
    setTasks((prev) => [task, ...prev]);
    return task;
  }

  // CHANGED: saves several edited fields of one task. Returns the updated task.
  async function updateTaskDetails(id, changes) {
    const current = tasks.find((t) => t.id === id);
    if (!current) throw new Error("Task not found.");
    const updated = await taskService.updateTaskDetails(id, changes, current);
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    return updated;
  }

  // CHANGED: like deleteTask, but THROWS on failure so the page can show clear feedback
  async function removeTask(id) {
    await taskService.deleteTask(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

    // CHANGED: saves edits to one task. It THROWS on failure so the edit window can show the message.
  async function editTask(id, changes) {
    const updated = await taskService.updateTask(id, changes);
    // Replace the old version in place (same id, so no duplicate is created)
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    return updated;
  }

    // CHANGED: changes one task's priority. The screen only updates AFTER Supabase confirms.
  async function changePriority(id, priority) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    if (task.priority.toLowerCase() === priority) return; // already that priority
    if (savingPriorityIds.current.has(id)) return; // already saving this task

    savingPriorityIds.current.add(id);
    setPendingPriority((prev) => ({ ...prev, [id]: priority })); // shows "Saving…"
    setError("");

    try {
      const updated = await taskService.updateTaskPriority(id, priority);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      // The task in `tasks` was never changed, so the previous priority stays visible
      setError(err.message);
    } finally {
      savingPriorityIds.current.delete(id);
      setPendingPriority((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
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

  return { tasks, loading, error, clearError, reload, addTasks, toggleTask, deleteTask, editTask, changePriority, pendingPriority, dropDocumentTasks };
}