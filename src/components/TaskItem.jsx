import { formatDate, daysUntil } from "../utils/helpers";
import "../tasks.css"; // CHANGED

export default function TaskItem({ task, onToggle, onDelete }) {
  const days = daysUntil(task.dueDate);
  const overdue = !task.completed && days !== null && days < 0;

  return (
    <div className={`task-item ${task.completed ? "done" : ""}`}>
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        aria-label={`Mark "${task.title}" as ${task.completed ? "pending" : "completed"}`}
      />
      <div className="task-info">
        <div className="task-title">{task.title}</div>
        {/* CHANGED: description */}
        {task.description && <div className="task-desc">{task.description}</div>}
        <div className="muted">
          {/* CHANGED: which document (assignment) this task came from */}
          {task.documentName && (
            <>
              <span className="task-doc" title={task.documentName}>📄 {task.documentName}</span> ·{" "}
            </>
          )}
          <span className={overdue ? "overdue" : ""}>
            {task.dueDate ? `Due ${formatDate(task.dueDate)}` : "Deadline: Not specified"}
            {overdue && " (overdue)"}
          </span>
        </div>
      </div>
      {/* CHANGED: status and priority badges */}
      <div className="task-badges">
        <span className={`badge st-${task.completed ? "completed" : "pending"}`}>
          {task.completed ? "Completed" : "Pending"}
        </span>
        {task.priority && (
          <span className={`badge ${task.priority.toLowerCase()}`}>{task.priority}</span>
        )}
      </div>
      {onDelete && (
        <button className="icon-btn" onClick={() => onDelete(task.id)} aria-label="Delete task">🗑️</button>
      )}
    </div>
  );
}