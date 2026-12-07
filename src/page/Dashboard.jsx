
import { Link } from "react-router-dom";
import StatCard from "../components/StatCard";
import TaskItem from "../components/TaskItem";
import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import { daysUntil, formatDate } from "../utils/helpers";

export default function Dashboard({ tasks, documents, onToggleTask }) {
  const completed = tasks.filter((t) => t.completed).length;
  const activeTasks = tasks.length - completed;

  const dueSoon = tasks.filter((t) => {
    const d = daysUntil(t.dueDate);
    return !t.completed && d !== null && d >= 0 && d <= 7;
  }).length;

  const upcoming = tasks
    .filter((t) => !t.completed && t.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const recentDocs = documents.slice(0, 3);

  // Tasks with deadlines within the next 7 days
  const weeklyTasks = tasks.filter((t) => {
    const d = daysUntil(t.dueDate);
    return d !== null && d >= 0 && d <= 7;
  });

  const weeklyCompleted = weeklyTasks.filter((t) => t.completed).length;

  const weeklyProgress = weeklyTasks.length
    ? Math.round((weeklyCompleted / weeklyTasks.length) * 100)
    : 0;

  // Select the nearest unfinished task
  const priorityTask = upcoming[0];

  // Generate a suggestion based on actual task data
  let suggestionTitle = "You're doing great!";
  let suggestionMessage =
    "Keep building your study habits. Small steps today can make a big difference.";

  if (dueSoon > 0 && priorityTask) {
    suggestionTitle = "A deadline is getting closer!";
    suggestionMessage = `You have ${dueSoon} unfinished task(s) due within the next 7 days. Consider starting with "${priorityTask.title || priorityTask.name || "your upcoming task"}" to stay on track.`;
  } else if (activeTasks > 0) {
    suggestionTitle = "Time to make some progress!";
    suggestionMessage =
      "You still have unfinished tasks. Try completing one small task today to keep your academic workload manageable.";
  } else if (tasks.length > 0 && activeTasks === 0) {
    suggestionTitle = "Amazing work!";
    suggestionMessage =
      "All your current tasks are completed. Take a moment to celebrate your progress and prepare for what's next!";
  } else {
    suggestionTitle = "Your journey starts here!";
    suggestionMessage =
      "Upload your first academic document or add a task to start organising your academic workload.";
  }

  return (
    <div className="dashboard-page">
      <PageHeader
        title="Welcome back! 👋"
        subtitle="Your academic journey at a glance. Let's make today count!"
      />

      {/* Academic Overview */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Academic Overview</h2>
            <p>Your current academic workload</p>
          </div>
        </div>

        <div className="dashboard-stats">
          <StatCard
            icon="📋"
            label="Active Tasks"
            value={activeTasks}
            color="blue"
          />
          <StatCard
            icon="⏰"
            label="Due in 7 Days"
            value={dueSoon}
            color="orange"
          />
          <StatCard
            icon="✅"
            label="Completed Tasks"
            value={completed}
            color="green"
          />
          <StatCard
            icon="📄"
            label="Documents"
            value={documents.length}
            color="purple"
          />
        </div>
      </section>

      {/* Today's Priority */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Today's Priority 🎯</h2>
            <p>Start with what matters most</p>
          </div>
          <Link to="/tasks">View Tasks →</Link>
        </div>

        {priorityTask ? (
          <div className="priority-card">
            <div className="priority-card-top">
              <span className="priority-label">NEXT UP</span>
              <span className="priority-icon">⭐</span>
            </div>

            <h3>
              {priorityTask.title ||
                priorityTask.name ||
                "Your upcoming task"}
            </h3>

            <p>
              {priorityTask.dueDate
                ? `Due ${formatDate(priorityTask.dueDate)}`
                : "No deadline set"}
            </p>

            <div className="priority-actions">
              <Link to="/tasks" className="btn primary">
                Continue Task →
              </Link>
            </div>
          </div>
        ) : (
          <div className="priority-card priority-empty">
            <span className="priority-icon">🎉</span>
            <h3>Nothing urgent right now!</h3>
            <p>
              You have no unfinished tasks with upcoming deadlines.
              Enjoy the breathing space or plan ahead.
            </p>
            <Link to="/tasks" className="btn primary">
              View My Tasks
            </Link>
          </div>
        )}
      </section>

      {/* Upcoming Tasks and Recent Documents */}
      <div className="dashboard-main-grid">
        <section className="card dashboard-panel">
          <div className="section-head">
            <div>
              <h2>Upcoming Tasks 📅</h2>
              <p className="muted">Keep an eye on what's coming next</p>
            </div>
            <Link to="/tasks">View all →</Link>
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              icon="✅"
              title="No tasks yet."
              message="Tasks appear here after you confirm information from an uploaded document."
            />
          ) : upcoming.length === 0 ? (
            <p className="muted dashboard-empty-message">
              No upcoming deadlines. You're all caught up!
            </p>
          ) : (
            upcoming.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={onToggleTask}
              />
            ))
          )}
        </section>

        <section className="card dashboard-panel">
          <div className="section-head">
            <div>
              <h2>Recent Documents 📄</h2>
              <p className="muted">Your latest study materials</p>
            </div>
            <Link to="/documents">View all →</Link>
          </div>

          {recentDocs.length === 0 ? (
            <EmptyState
              icon="📄"
              title="No documents yet."
              message="Upload your first academic document to get started."
            />
          ) : (
            recentDocs.map((doc) => (
              <div key={doc.id} className="mini-doc">
                <span>📄</span>
                <div>
                  <div className="task-title">{doc.name}</div>
                  <div className="muted">
                    {doc.type} · {formatDate(doc.uploadedAt)}
                  </div>
                </div>
              </div>
            ))
          )}

          <Link to="/upload" className="btn primary block">
            + Upload a Document
          </Link>
        </section>
      </div>

      {/* Weekly Progress */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Weekly Progress 📈</h2>
            <p>Your task completion progress for upcoming deadlines</p>
          </div>
          <Link to="/tasks">Manage Tasks →</Link>
        </div>

        <div className="weekly-progress-card">
          <div className="weekly-progress-info">
            <div>
              <span className="weekly-progress-caption">
                Tasks due within 7 days
              </span>
              <div className="weekly-progress-number">
                {weeklyProgress}%
              </div>
              <p className="muted">
                {weeklyCompleted} of {weeklyTasks.length} tasks completed
              </p>
            </div>
            <div className="weekly-progress-icon">🌱</div>
          </div>

          <div
            className="weekly-progress-track"
            role="progressbar"
            aria-valuenow={weeklyProgress}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              className="weekly-progress-fill"
              style={{ width: `${weeklyProgress}%` }}
            />
          </div>

          <p className="weekly-progress-footer">
            {weeklyTasks.length === 0
              ? "No tasks due within the next 7 days. Time to plan ahead!"
              : weeklyProgress === 100
              ? "Wonderful! You've completed all tasks due within the next 7 days."
              : "Keep going! Every completed task brings you closer to your goals."}
          </p>
        </div>
      </section>

      {/* Lulu's Smart Suggestion */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Lulu's Smart Suggestion 💜</h2>
            <p>A little guidance for your academic journey</p>
          </div>
        </div>

        <div className="lulu-suggestion-card">
          <div className="lulu-avatar">🦉</div>

          <div className="lulu-suggestion-content">
            <span className="lulu-suggestion-tag">
              A LITTLE TIP FROM LULU
            </span>

            <h3>{suggestionTitle}</h3>
            <p>{suggestionMessage}</p>

            <div className="lulu-encouragement">
              One step at a time. You've got this! ✨
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
