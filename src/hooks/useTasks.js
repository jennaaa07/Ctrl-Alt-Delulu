import { useCallback, useEffect, useRef, useState } from "react";
import * as taskService from "../services/taskService";

async function syncAutoPriorities(list) {
  const outdated = list.filter(
    (t) => !t.priorityIsManual && t.storedPriority !== t.priority.toLowerCase()
  );
  for (const priority of ["high", "medium", "low"]) {
    const ids = outdated.filter((t) => t.priority.toLowerCase() === priority).map((t) => t.id);
    try {
      await taskService.syncAutoPriority(priority, ids);
    } catch (err) {
      console.warn("Could not save automatic priorities:", err.message);
    }
  }
}

export default function useTasks(userId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
   
  const [pendingPriority, setPendingPriority] = useState({});
  const savingPriorityIds = useRef(new Set()); 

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
      syncAutoPriorities(list); 
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    reload();
  }, [reload]);

  
  async function addTasks(documentId, drafts) {
    const { added, skipped } = await taskService.saveTasks(documentId, drafts);
    setTasks((prev) => [...added, ...prev]);
    return { added: added.length, skipped };
  }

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

  async function createTask(fields) {
    const task = await taskService.createTask(fields);
    setTasks((prev) => [task, ...prev]);
    return task;
  }

  async function updateTaskDetails(id, changes) {
    const current = tasks.find((t) => t.id === id);
    if (!current) throw new Error("Task not found.");
    const updated = await taskService.updateTaskDetails(id, changes, current);
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    return updated;
  }

  async function removeTask(id) {
    await taskService.deleteTask(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  async function editTask(id, changes) {
    const updated = await taskService.updateTask(id, changes);
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    return updated;
  }

  async function changePriority(id, priority) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    if (task.priority.toLowerCase() === priority) return; 
    if (savingPriorityIds.current.has(id)) return;

    savingPriorityIds.current.add(id);
    setPendingPriority((prev) => ({ ...prev, [id]: priority })); 
    setError("");

    try {
      const updated = await taskService.updateTaskPriority(id, priority);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {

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

  
  const dropDocumentTasks = (documentId) =>
    setTasks((prev) => prev.filter((t) => t.documentId !== documentId));

  const clearError = () => setError("");

  return { tasks, loading, error, clearError, reload, addTasks, toggleTask, deleteTask, editTask, changePriority, pendingPriority, dropDocumentTasks };
}