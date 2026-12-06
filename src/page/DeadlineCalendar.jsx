import { useEffect, useMemo, useState } from "react";
import StatCard from "../components/StatCard";
import CalendarPanel from "../components/calendar/CalendarPanel";
import TaskPanel from "../components/calendar/TaskPanel";
import TaskFormModal from "../components/calendar/TaskFormModal";
import TaskDrawer from "../components/calendar/TaskDrawer";
import useSubtasks from "../hooks/useSubtasks";
import { useAuth } from "../context/AuthContext";
import { fromDateString, isOverdue, todayString } from "../utils/calendar";
import "../calendar.css";

export default function DeadlineCalendar({
  tasks, loading, error, onClearError,
  onCreateTask, onUpdateTask, onToggleTask, onRemoveTask,
}) {
  const { user } = useAuth();
  const subtaskStore = useSubtasks(user?.id);

  const [view, setView] = useState("month"); // month | week | day
  const [cursor, setCursor] = useState(() => new Date()); // the date the calendar is looking at
  const [selectedDate, setSelectedDate] = useState(null); // "YYYY-MM-DD" filter for the list
  const [showForm, setShowForm] = useState(false);
  const [openTaskId, setOpenTaskId] = useState(null);
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }

  const today = todayString();

  // Feedback messages disappear by themselves
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Summary cards: always calculated from the real tasks
  const stats = useMemo(
    () => ({
      total: tasks.length,
      completed: tasks.filter((t) => t.status === "completed").length,
      inProgress: tasks.filter((t) => t.status === "in_progress").length,
      overdue: tasks.filter((t) => isOverdue(t, today)).length,
    }),
    [tasks, today]
  );

  const openTask = tasks.find((t) => t.id === openTaskId) || null;

  function handleSelectDate(dateString) {
    setSelectedDate((current) => (current === dateString ? null : dateString)); // click again to clear
    if (view !== "month") setCursor(fromDateString(dateString));
  }

  async function handleCreate(fields) {
    const task = await onCreateTask(fields); // throws if saving fails (the form shows the message)
    setShowForm(false);
    if (fields.subtasks.length > 0) {
      try {
        await subtaskStore.addSubtasks(task.id, fields.subtasks);
        setNotice({ type: "success", text: `Task "${task.title}" was added.` });
      } catch (err) {
        setNotice({ type: "error", text: `Task added, but its subtasks couldn't be saved: ${err.message}` });
      }
    } else {
      setNotice({ type: "success", text: `Task "${task.title}" was added.` });
    }
    setCursor(task.dueDate ? fromDateString(task.dueDate) : new Date()); // show it on the calendar
  }

  async function handleUpdate(id, changes) {
    const updated = await onUpdateTask(id, changes);
    setNotice({ type: "success", text: "Changes saved." });
    return updated;
  }

  async function handleDelete(id) {
    const title = openTask?.title || "Task";
    await onRemoveTask(id); // throws if deleting fails (the drawer shows the message)
    setOpenTaskId(null);
    setNotice({ type: "success", text: `"${title}" was deleted.` });
  }

  const show = (value) => (loading ? "…" : value);

  return (
    <div className="dc-page">
      <div className="section-head">
        <div>
          <h1>Deadline Calendar</h1>
          <p className="muted">See every deadline on a calendar and manage your tasks in one place.</p>
        </div>
      </div>

      {notice && (
        <div className={`dc-notice ${notice.type}`} role="status" aria-live="polite">{notice.text}</div>
      )}
      {error && (
        <div className="banner error">
          <span>{error}</span>
          <button onClick={onClearError}>Dismiss</button>
        </div>
      )}
      {subtaskStore.error && (
        <div className="banner error"><span>{subtaskStore.error}</span></div>
      )}

      <div className="grid stats">
        <StatCard icon="📋" label="Total tasks" value={show(stats.total)} color="blue" />
        <StatCard icon="✅" label="Completed" value={show(stats.completed)} color="green" />
        <StatCard icon="⏳" label="In progress" value={show(stats.inProgress)} color="purple" />
        <StatCard icon="⚠️" label="Overdue" value={show(stats.overdue)} color="red" />
      </div>

      <div className="dc-layout">
        <CalendarPanel
          tasks={tasks}
          view={view}
          onViewChange={setView}
          cursor={cursor}
          onCursorChange={setCursor}
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          onOpenTask={setOpenTaskId}
          today={today}
        />
        <TaskPanel
          tasks={tasks}
          subtasksByTask={subtaskStore.byTask}
          loading={loading}
          selectedDate={selectedDate}
          onClearDate={() => setSelectedDate(null)}
          onAdd={() => setShowForm(true)}
          onOpen={setOpenTaskId}
          onToggle={onToggleTask}
          today={today}
        />
      </div>

      {showForm && (
        <TaskFormModal
          defaultDueDate={selectedDate || ""}
          onSave={handleCreate}
          onClose={() => setShowForm(false)}
        />
      )}

      {openTask && (
        <TaskDrawer
          task={openTask}
          subtasks={subtaskStore.byTask.get(openTask.id) || []}
          today={today}
          onSave={handleUpdate}
          onDelete={handleDelete}
          onClose={() => setOpenTaskId(null)}
          subtaskActions={{
            add: subtaskStore.addSubtasks,
            toggle: subtaskStore.toggleSubtask,
            rename: subtaskStore.renameSubtask,
            remove: subtaskStore.removeSubtask,
          }}
        />
      )}
    </div>
  );
}