import { useState } from "react";
import TaskItem from "../components/TaskItem";
import EmptyState from "../components/EmptyState";

export default function MyTasks({ tasks, onToggleTask, onDeleteTask }) {
  const [filter, setFilter] = useState("all");

  const visible = tasks.filter((t) => {
    if (filter === "pending") return !t.completed;
    if (filter === "completed") return t.completed;
    return true;
  });

  return (
    <div>
      <h1>My Tasks</h1>
      <p className="muted">
        Tasks created from document information you have confirmed.
      </p>

      {tasks.length === 0 ? (
        <div className="card" style={{ marginTop: 20 }}>
          <EmptyState
            icon="✅"
            title="No tasks yet."
            message="Tasks will appear here after you confirm information from an uploaded document."
          />
        </div>
      ) : (
        <>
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
            {visible.length === 0 && <p className="muted">No tasks in this view.</p>}
            {visible.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={onToggleTask}
                onDelete={onDeleteTask}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}