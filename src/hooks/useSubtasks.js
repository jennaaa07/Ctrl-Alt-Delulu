import { useCallback, useEffect, useMemo, useState } from "react";
import * as subtaskService from "../services/subtaskService";

export default function useSubtasks(userId) {
  const [subtasks, setSubtasks] = useState([]);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!userId) {
      setSubtasks([]);
      return;
    }
    try {
      setError("");
      setSubtasks(await subtaskService.listSubtasks());
    } catch (err) {
      setError(err.message);
    }
  }, [userId]);

  useEffect(() => {
    reload();
  }, [reload]);

  // taskId -> its subtasks in order
  const byTask = useMemo(() => {
    const map = new Map();
    subtasks.forEach((s) => {
      if (!map.has(s.taskId)) map.set(s.taskId, []);
      map.get(s.taskId).push(s);
    });
    map.forEach((list) => list.sort((a, b) => a.position - b.position || a.createdAt.localeCompare(b.createdAt)));
    return map;
  }, [subtasks]);

  // All the functions below THROW on failure, so the screen that calls them can show the message
  async function addSubtasks(taskId, titles) {
    const start = byTask.get(taskId)?.length || 0;
    const added = await subtaskService.addSubtasks(taskId, titles, start);
    setSubtasks((prev) => [...prev, ...added]);
  }

  async function renameSubtask(id, title) {
    const updated = await subtaskService.updateSubtask(id, { title });
    setSubtasks((prev) => prev.map((s) => (s.id === id ? updated : s)));
  }

  async function removeSubtask(id) {
    await subtaskService.deleteSubtask(id);
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  }

  // The tick appears instantly and is undone if saving fails
  async function toggleSubtask(id) {
    const subtask = subtasks.find((s) => s.id === id);
    if (!subtask) return;
    const apply = (completed) =>
      setSubtasks((prev) => prev.map((s) => (s.id === id ? { ...s, completed } : s)));
    apply(!subtask.completed);
    try {
      await subtaskService.updateSubtask(id, { completed: !subtask.completed });
    } catch (err) {
      apply(subtask.completed);
      throw err;
    }
  }

  return { subtasks, byTask, error, reload, addSubtasks, renameSubtask, removeSubtask, toggleSubtask };
}