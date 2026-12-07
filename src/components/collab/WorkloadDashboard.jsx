import StatCard from "../StatCard";
import Avatar from "./Avatar";
import { formatHours, hoursOf, isHardTask } from "../../utils/distribution";

const STATUS_LABEL = { pending: "Not Started", in_progress: "In Progress", completed: "Completed" };

export default function WorkloadDashboard({ tasks, members }) {
  const memberIds = new Set(members.map((m) => m.userId));
  const totalHours = tasks.reduce((sum, t) => sum + hoursOf(t), 0);
  const doneHours = tasks.filter((t) => t.status === "completed").reduce((sum, t) => sum + hoursOf(t), 0);
  const overall = totalHours ? Math.round((doneHours / totalHours) * 100) : 0;
  const unassigned = tasks.filter((t) => !t.assigneeId).length;
  const formerMember = tasks.filter((t) => t.assigneeId && !memberIds.has(t.assigneeId)).length;

  // One entry per real member
  const stats = members.map((m) => {
    const mine = tasks.filter((t) => t.assigneeId === m.userId);
    const done = mine.filter((t) => t.status === "completed").length;
    return {
      member: m,
      tasks: mine,
      count: mine.length,
      hours: mine.reduce((sum, t) => sum + hoursOf(t), 0),
      hard: mine.filter(isHardTask).length,
      done,
      percent: mine.length ? Math.round((done / mine.length) * 100) : 0,
    };
  });

  const fairShare = members.length ? stats.reduce((sum, s) => sum + s.hours, 0) / members.length : 0;
  const maxHours = Math.max(1, ...stats.map((s) => s.hours));

  // Compare each person's hours with the group average
  const level = (hours) => {
    if (fairShare === 0) return { key: "balanced", label: "No work yet" };
    const ratio = hours / fairShare;
    if (ratio > 1.35) return { key: "over", label: "Heavy" };
    if (ratio > 1.15) return { key: "high", label: "Above average" };
    if (ratio < 0.65) return { key: "low", label: "Light" };
    return { key: "balanced", label: "Balanced" };
  };

  return (
    <section className="cb-workload">
      <div className="grid stats cb-stats">
        <StatCard icon="📋" label="Assignment tasks" value={tasks.length} color="blue" />
        <StatCard icon="👥" label="Group members" value={members.length} color="purple" />
        <StatCard icon="⏱️" label="Estimated total" value={formatHours(totalHours)} color="orange" />
        <StatCard icon="✅" label="Overall progress" value={`${overall}%`} color="green" />
      </div>

      <div className="card">
        <div className="cb-progress-top">
          <strong>Workload distribution</strong>
          <span className="muted small">
            Fair share: {formatHours(fairShare)} each
            {unassigned > 0 && ` · ${unassigned} unassigned`}
            {formerMember > 0 && ` · ${formerMember} owned by former members`}
          </span>
        </div>
        <div className="dc-progress" aria-hidden="true">
          <div className="dc-progress-bar" style={{ width: `${overall}%` }} />
        </div>
        <p className="muted small" style={{ marginTop: 6 }}>Progress by estimated hours completed.</p>
      </div>

      {stats.length === 0 ? null : (
        <div className="cb-wl-grid">
          {stats.map(({ member, tasks: mine, count, hours, hard, done, percent }) => {
            const lvl = level(hours);
            return (
              <article key={member.userId} className="card cb-wl-card">
                <div className="cb-wl-head">
                  <Avatar name={member.name} email={member.email} url={member.avatarUrl} size={40} />
                  <div className="cb-wl-name">
                    <div className="task-title">{member.name || member.email}</div>
                    <div className="muted small">{member.role === "owner" ? "Owner" : "Member"}</div>
                  </div>
                  <span className={`cb-level ${lvl.key}`}>{lvl.label}</span>
                </div>

                <div className="cb-wl-numbers">
                  <span><strong>{count}</strong> task{count === 1 ? "" : "s"}</span>
                  <span><strong>{formatHours(hours)}</strong> estimated</span>
                  <span><strong>{hard}</strong> hard</span>
                </div>

                {/* Workload bar, with a marker for the group average */}
                <div className="cb-wl-bar" title={`${formatHours(hours)} of work (group average ${formatHours(fairShare)})`}>
                  <div className={`cb-wl-fill ${lvl.key}`} style={{ width: `${(hours / maxHours) * 100}%` }} />
                  <div className="cb-wl-mark" style={{ left: `${(fairShare / maxHours) * 100}%` }} />
                </div>

                <div className="cb-wl-done">
                  <span className="muted small">Completed</span>
                  <span className="small"><strong>{percent}%</strong> ({done}/{count})</span>
                </div>
                <div className="dc-progress" aria-hidden="true">
                  <div className="dc-progress-bar" style={{ width: `${percent}%` }} />
                </div>

                <details className="cb-wl-tasks">
                  <summary>{count === 0 ? "No tasks assigned" : "View tasks"}</summary>
                  {mine.map((t) => (
                    <div key={t.id} className="cb-wl-task">
                      <span className={`cb-dot ${t.status}`} title={STATUS_LABEL[t.status]} />
                      <span className="cb-wl-tasktitle">{t.title}</span>
                      <span className="muted small">{formatHours(hoursOf(t))}</span>
                    </div>
                  ))}
                </details>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}