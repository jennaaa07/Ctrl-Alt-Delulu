import { Link } from "react-router-dom";
import StatCard from "../components/StatCard";
import TaskItem from "../components/TaskItem";
import { daysUntil, formatDate } from "../utils/helpers";

export default function Dashboard({ tasks, documents, onToggleTask }) {
  // Count completed tasks
  const completed = tasks.filter((t) => t.completed).length;

  // Count unfinished tasks due within the next 7 days
  const dueSoon = tasks.filter((t) => {
    const d = daysUntil(t.dueDate);
    return !t.completed && d !== null && d >= 0 && d <= 7;
  }).length;

  // Pending tasks that have a deadline, earliest first, max 5
  const upcoming = tasks
    .filter((t) => !t.completed && t.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  // Show only the first 3 documents
  const recentDocs = documents.slice(0, 3);

  return (
    <div>
      <h1>Welcome back 👋</h1>
      <p className="muted">Here's a summary of your academic workload.</p>

      <div className="grid stats">
        <StatCard icon="📋" label="Total tasks" value={tasks.length} color="blue" />
        <StatCard icon="⏰" label="Due in 7 days" value={dueSoon} color="orange" />
        <StatCard icon="✅" label="Completed" value={completed} color="green" />
        <StatCard icon="📄" label="Documents" value={documents.length} color="purple" />
      </div>

      <div className="grid two-col">
        <section className="card">
          <div className="section-head">
            <h2>Upcoming tasks</h2>
            <Link to="/tasks">View all</Link>
          </div>
          {upcoming.length === 0 && <p className="muted">No upcoming tasks. 🎉</p>}
          {upcoming.map((task) => (
            <TaskItem key={task.id} task={task} onToggle={onToggleTask} />
          ))}
        </section>

        <section className="card">
          <div className="section-head">
            <h2>Recent documents</h2>
            <Link to="/documents">View all</Link>
          </div>
          {recentDocs.length === 0 && <p className="muted">No documents yet.</p>}
          {recentDocs.map((doc) => (
            <div key={doc.id} className="mini-doc">
              <span>📄</span>
              <div>
                <div className="task-title">{doc.name}</div>
                <div className="muted">
                  {doc.type} · {formatDate(doc.uploadedAt)}
                </div>
              </div>
            </div>
          ))}
          <Link to="/upload" className="btn primary block">
            + Upload a document
          </Link>
        </section>
      </div>
    </div>
  );
}