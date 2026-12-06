import { useMemo } from "react";
import {
  WEEKDAYS, addDays, addMonths, fromDateString, monthGrid, toDateString, viewTitle, weekDays,
  statusInfo, formatShortDate,
} from "../../utils/calendar";
import { sortTasks } from "../../utils/priority";

const VIEWS = [["month", "Month"], ["week", "Week"], ["day", "Day"]];
const prio = (task) => task.priority.toLowerCase();

export default function CalendarPanel({
  tasks, view, onViewChange, cursor, onCursorChange, selectedDate, onSelectDate, onOpenTask, today,
}) {
  // "2026-12-20" -> tasks due that day. Calendar and list both come from the same `tasks`,
  // so they can never disagree.
  const byDate = useMemo(() => {
    const map = new Map();
    tasks.forEach((t) => {
      if (!t.dueDate) return;
      if (!map.has(t.dueDate)) map.set(t.dueDate, []);
      map.get(t.dueDate).push(t);
    });
    map.forEach((list, key) => map.set(key, sortTasks(list)));
    return map;
  }, [tasks]);

  const shift = (direction) =>
    onCursorChange(
      view === "month" ? addMonths(cursor, direction) : addDays(cursor, direction * (view === "week" ? 7 : 1))
    );

  const chip = (task) => (
    <button
      key={task.id}
      className={`dc-chip ${prio(task)} ${task.completed ? "done" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        onOpenTask(task.id);
      }}
      title={`${task.title} · ${task.priority} priority`}
    >
      {task.title}
    </button>
  );

  return (
    <section className="card dc-calendar">
      <div className="dc-toolbar">
        <div className="dc-nav">
          <button className="dc-iconbtn" onClick={() => shift(-1)} aria-label="Previous">‹</button>
          <button className="dc-iconbtn" onClick={() => shift(1)} aria-label="Next">›</button>
          <button className="btn secondary small" onClick={() => onCursorChange(fromDateString(today))}>Today</button>
        </div>
        <h2 className="dc-title">{viewTitle(view, cursor)}</h2>
        <div className="dc-views" role="group" aria-label="Calendar view">
          {VIEWS.map(([value, label]) => (
            <button
              key={value}
              className={`dc-view ${view === value ? "active" : ""}`}
              aria-pressed={view === value}
              onClick={() => onViewChange(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === "month" && (
        <div className="dc-month">
          <div className="dc-weekdays">
            {WEEKDAYS.map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="dc-grid">
            {monthGrid(cursor).map((date) => {
              const key = toDateString(date);
              const list = byDate.get(key) || [];
              const classes = [
                "dc-cell",
                date.getMonth() !== cursor.getMonth() ? "outside" : "",
                key === today ? "today" : "",
                key === selectedDate ? "selected" : "",
              ].join(" ");
              return (
                <div key={key} className={classes} onClick={() => onSelectDate(key)}>
                  <div className="dc-cell-head">
                    <button
                      className="dc-daynum"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDate(key);
                      }}
                      aria-label={`${formatShortDate(key)}, ${list.length} task${list.length === 1 ? "" : "s"}`}
                    >
                      {date.getDate()}
                    </button>
                    {list.length > 0 && <span className="dc-count" title={`${list.length} task(s)`}>{list.length}</span>}
                  </div>
                  <div className="dc-chips">
                    {list.slice(0, 2).map(chip)}
                    {list.length > 2 && <span className="dc-more">+{list.length - 2} more</span>}
                  </div>
                  <div className="dc-dots">
                    {list.slice(0, 4).map((t) => (
                      <span key={t.id} className={`dc-dot ${prio(t)} ${t.completed ? "done" : ""}`} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "week" && (
        <div className="dc-week">
          {weekDays(cursor).map((date, i) => {
            const key = toDateString(date);
            const list = byDate.get(key) || [];
            return (
              <div key={key} className={`dc-wcol ${key === today ? "today" : ""} ${key === selectedDate ? "selected" : ""}`}>
                <button className="dc-whead" onClick={() => onSelectDate(key)}>
                  <span>{WEEKDAYS[i]}</span>
                  <strong>{date.getDate()}</strong>
                  {list.length > 0 && <span className="dc-count">{list.length}</span>}
                </button>
                <div className="dc-wlist">
                  {list.map(chip)}
                  {list.length === 0 && <span className="muted small">No tasks</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === "day" && (
        <div className="dc-day">
          {(byDate.get(toDateString(cursor)) || []).map((task) => {
            const status = statusInfo(task, today);
            return (
              <button key={task.id} className="dc-daycard" onClick={() => onOpenTask(task.id)}>
                <span className={`dc-pill prio ${prio(task)}`}>{task.priority}</span>
                <span className="dc-daytitle">{task.title}</span>
                <span className={`dc-pill status ${status.key}`}>{status.label}</span>
              </button>
            );
          })}
          {!(byDate.get(toDateString(cursor)) || []).length && (
            <p className="muted dc-dayempty">No tasks due on this day.</p>
          )}
        </div>
      )}
    </section>
  );
}