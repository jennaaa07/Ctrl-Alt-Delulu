// Priority rules, kept in ONE place so every screen uses the same logic.
// Deadlines are CALENDAR DATES ("YYYY-MM-DD"), so we count days between dates, never hours.

export const PRIORITIES = ["high", "medium", "low"];

const DAY_MS = 24 * 60 * 60 * 1000;

// Number of calendar days from today until the deadline.
// 0 = today, 1 = tomorrow, negative = overdue, null = no deadline.
export function daysUntilDeadline(dateString, now = new Date()) {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}/.test(dateString)) return null;
  const [y, m, d] = dateString.slice(0, 10).split("-").map(Number);

  // Both dates are turned into "midnight UTC" of their calendar day.
  // Time zones and daylight saving can't shift the result, so the difference is a whole number.
  const deadline = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()); // today's date on the user's device
  return Math.round((deadline - today) / DAY_MS);
}

// High: within 7 days (today included). Medium: 8-14 days. Low: more than 14 days.
// No deadline: medium.
export function calculatePriority(dateString, now = new Date()) {
  const days = daysUntilDeadline(dateString, now);
  if (days === null) return "medium";
  if (days <= 7) return "high"; // includes today and overdue
  if (days <= 14) return "medium";
  return "low";
}

const RANK = { high: 0, medium: 1, low: 2 };

// High first, then Medium, then Low.
// Inside a group: nearest deadline first, tasks WITHOUT a deadline last.
// Returns a new array, so the original is not changed.
export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const rankA = RANK[(a.priority || "").toLowerCase()] ?? 1;
    const rankB = RANK[(b.priority || "").toLowerCase()] ?? 1;
    if (rankA !== rankB) return rankA - rankB;

    const dateA = a.dueDate || "";
    const dateB = b.dueDate || "";
    if (dateA && dateB && dateA !== dateB) return dateA < dateB ? -1 : 1; // "YYYY-MM-DD" sorts correctly as text
    if (dateA && !dateB) return -1;
    if (!dateA && dateB) return 1;

    return a.title.localeCompare(b.title); // same priority and date: alphabetical, so the order is stable
  });
}