import { formatDate, daysUntil } from "../utils/helpers";
import PrioritySelector from "./PrioritySelector"; // CHANGED
import "../tasks.css";

const PRIORITY_VALUES = ["high", "medium", "low"];

// CHANGED: two new optional props, onPriorityChange and priorityPending
export default function TaskItem({ task, onToggle, onDelete, onEdit, onPriorityChange, priorityPending }) {
  const days = daysUntil(task.dueDate);
  const overdue = !task.completed && days !== null && days < 0;

  // CHANGED: "High" -> "high". Anything unexpected is shown as "medium".
  const rawPriority = (task.priority || "").toLowerCase();
  const priority = PRIORITY_VALUES.includes(rawPriority) ? rawPriority : "medium";

  return (
    <div
      className={`task-item ${task.completed ? "done" : ""} ${
        onPriorityChange ? `prio-${priority}` : "" // CHANGED: coloured edge stripe in My Tasks
      }`}
    >
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        aria-label={`Mark "${task.title}" as ${task.completed ? "pending" : "completed"}`}
      />
      <div className="task-info">
        <div className="task-title">{task.title}</div>
        {task.description && <div className="task-desc">{task.description}</div>}
        <div className="muted">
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

        {/* CHANGED: change the priority without opening the Edit window */}
        {onPriorityChange && (
          <PrioritySelector
            value={priority}
            pendingValue={priorityPending}
            isManual={task.priorityIsManual}
            taskTitle={task.title}
            onChange={(newPriority) => onPriorityChange(task.id, newPriority)}
          />
        )}
      </div>

      <div className="task-badges">
        <span className={`badge st-${task.completed ? "completed" : task.status === "in_progress" ? "in_progress" : "pending"}`}>
          {task.completed ? "Completed" : task.status === "in_progress" ? "In Progress" : "Pending"}
        </span>
        {/* CHANGED: the selector already shows the priority, so the badge is only used where there is no selector */}
        {!onPriorityChange && task.priority && (
          <span className={`badge ${task.priority.toLowerCase()}`}>{task.priority}</span>
        )}
      </div>

      {(onEdit || onDelete) && (
        <div className="task-actions">
          {onEdit && (
            <button
              className="task-edit-btn"
              onClick={() => onEdit(task)}
              aria-label={`Edit task "${task.title}"`}
            >
              ✏️ Edit
            </button>
          )}
          {onDelete && (
            <button className="icon-btn" onClick={() => onDelete(task.id)} aria-label="Delete task">🗑️</button>
          )}
        </div>
      )}
    </div>
  );
}