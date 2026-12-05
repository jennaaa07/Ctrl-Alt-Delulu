import { formatDate, daysUntil } from "../utils/helpers";

export default function TaskItem({ task, onToggle, onDelete }) {
  const days = daysUntil(task.dueDate);
  const overdue = !task.completed && days !== null && days < 0;

  return (
    <div className={`task-item ${task.completed ? "done" : ""}`}>
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        aria-label={`Mark "${task.title}" as complete`}
      />
      <div className="task-info">
        <div className="task-title">{task.title}</div>
        <div className="muted">
          {task.course || "No course"} ·{" "}
          <span className={overdue ? "overdue" : ""}>
            {task.dueDate ? `Due ${formatDate(task.dueDate)}` : "No deadline"}
            {overdue && " (overdue)"}
          </span>
        </div>
      </div>
      {task.priority && (
          <span className={`badge ${task.priority.toLowerCase()}`}>{task.priority}</span>
      )}
      {onDelete && (
        <button className="icon-btn" onClick={() => onDelete(task.id)} aria-label="Delete task">🗑️</button>
      )}
    </div>
  );
}