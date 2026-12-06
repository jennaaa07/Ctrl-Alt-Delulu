export const TASK_CATEGORIES = ["University", "Work", "Personal", "Projects", "Others"];

// "pending" is shown as "To Do"
export const TASK_STATUSES = [
  { value: "pending", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

export const REMINDERS = [
  { value: "none", label: "No reminder" },
  { value: "on_due_date", label: "On the due date" },
  { value: "1_day_before", label: "1 day before" },
  { value: "3_days_before", label: "3 days before" },
  { value: "1_week_before", label: "1 week before" },
];

// "auto" = worked out from the due date (your existing automatic-priority rule)
export const PRIORITY_CHOICES = [
  { value: "auto", label: "Automatic (from due date)" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];