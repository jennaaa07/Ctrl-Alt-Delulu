export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const pad = (n) => String(n).padStart(2, "0");

// Date -> "YYYY-MM-DD" using the user's own calendar
export const toDateString = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// "YYYY-MM-DD" -> Date at local midnight
export function fromDateString(str) {
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const todayString = () => toDateString(new Date());

export function addDays(date, n) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + n);
  return d;
}

export const addMonths = (date, n) => new Date(date.getFullYear(), date.getMonth() + n, 1);

// Weeks start on Monday
export function startOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

// 6 weeks x 7 days = 42 cells that cover the month
export function monthGrid(date) {
  const start = startOfWeek(new Date(date.getFullYear(), date.getMonth(), 1));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function weekDays(date) {
  const start = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function viewTitle(view, date) {
  if (view === "month") return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  if (view === "week") {
    const days = weekDays(date);
    const first = days[0].toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    const last = days[6].toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    return `${first} – ${last}`;
  }
  return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function formatShortDate(str) {
  if (!str) return "No due date";
  return fromDateString(str).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// Overdue = has a due date in the past AND is not completed. Calculated, never stored.
export const isOverdue = (task, today = todayString()) =>
  Boolean(task.dueDate) && task.status !== "completed" && task.dueDate < today;

// The status badge a task shows. "overdue" wins over "To Do" / "In Progress".
export function statusInfo(task, today = todayString()) {
  if (task.status === "completed") return { key: "completed", label: "Completed" };
  if (isOverdue(task, today)) return { key: "overdue", label: "Overdue" };
  if (task.status === "in_progress") return { key: "in_progress", label: "In Progress" };
  return { key: "todo", label: "To Do" };
}