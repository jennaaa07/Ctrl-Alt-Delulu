// Returns a date string (YYYY-MM-DD) that is `days` from today.
// Used only for SAMPLE data so the demo always looks current.
export function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export function formatDate(dateString) {
  if (!dateString) return "No deadline";
  return new Date(dateString).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Whole days from today until the date (negative = overdue)
export function daysUntil(dateString) {
  if (!dateString) return null;
  const today = new Date(new Date().toDateString());
  return Math.round((new Date(dateString) - today) / 86400000);
}