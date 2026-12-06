export const PRIORITIES = ["high", "medium", "low"];

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysUntilDeadline(dateString, now = new Date()) {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}/.test(dateString)) return null;
  const [y, m, d] = dateString.slice(0, 10).split("-").map(Number);

  const deadline = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()); 
  return Math.round((deadline - today) / DAY_MS);
}

export function calculatePriority(dateString, now = new Date()) {
  const days = daysUntilDeadline(dateString, now);
  if (days === null) return "medium";
  if (days <= 7) return "high"; 
  if (days <= 14) return "medium";
  return "low";
}

const RANK = { high: 0, medium: 1, low: 2 };

export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const rankA = RANK[(a.priority || "").toLowerCase()] ?? 1;
    const rankB = RANK[(b.priority || "").toLowerCase()] ?? 1;
    if (rankA !== rankB) return rankA - rankB;

    const dateA = a.dueDate || "";
    const dateB = b.dueDate || "";
    if (dateA && dateB && dateA !== dateB) return dateA < dateB ? -1 : 1; 
    if (dateA && !dateB) return -1;
    if (!dateA && dateB) return 1;

    return a.title.localeCompare(b.title); 
  });
}