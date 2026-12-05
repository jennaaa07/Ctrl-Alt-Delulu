import { useState } from "react";
import TaskItem from "../components/TaskItem";

export default function MyTasks({ tasks, onToggleTask, onAddTask, onDeleteTask }) {
  const [filter, setFilter] = useState("all");
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("Medium");

  // Apply the All / Pending / Completed filter
  const visible = tasks.filter((t) => {
    if (filter === "pending") return !t.completed;
    if (filter === "completed") return t.completed;
    return true;
  });

  function handleAdd(e) {
    e.preventDefault(); // stop the page from reloading
    if (!title.trim()) return;
    onAddTask({ title: title.trim(), course: course.trim(), dueDate, priority });
    // Clear the form
    setTitle("");
    setCourse("");
    setDueDate("");
    setPriority("Medium");
  }

  return (
    <div>
      <h1>My Tasks</h1>
      <p className="muted">
        Add tasks manually. Later, AI will suggest them from your documents.
      </p>

      <form className="card add-task" onSubmit={handleAdd}>
        <input
          type="text"
          placeholder="Task title *"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Course"
          value={course}
          onChange={(e) => setCourse(e.target.value)}
        />
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
        <button className="btn primary" type="submit">
          Add task
        </button>
      </form>

      <div className="tabs">
        {["all", "pending", "completed"].map((f) => (
          <button
            key={f}
            className={`tab ${filter === f ? "active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="card">
        {visible.length === 0 && <p className="muted">No tasks here.</p>}
        {visible.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            onToggle={onToggleTask}
            onDelete={onDeleteTask}
          />
        ))}
      </div>
    </div>
  );
}