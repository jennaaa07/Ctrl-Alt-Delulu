import { fromDateString, toDateString } from "./calendar";

// A real calendar date in YYYY-MM-DD form (rejects things like 2026-02-31)
export function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  return toDateString(fromDateString(value)) === value;
}

// Returns an object of error messages. An empty object means "valid".
export function validateTaskFields(form, { requireDue = true } = {}) {
  const errors = {};
  const title = (form.title || "").trim();

  if (!title) errors.title = "Please enter a task name.";
  else if (title.length > 200) errors.title = "The task name must be 200 characters or fewer.";

  if ((form.description || "").trim().length > 2000) {
    errors.description = "The description must be 2000 characters or fewer.";
  }

  if (!form.dueDate) {
    if (requireDue) errors.dueDate = "Please choose a due date.";
  } else if (!isValidDate(form.dueDate)) {
    errors.dueDate = "Please choose a valid due date.";
  }

  if (form.startDate && !isValidDate(form.startDate)) {
    errors.startDate = "Please choose a valid start date.";
  } else if (form.startDate && form.dueDate && isValidDate(form.dueDate) && form.startDate > form.dueDate) {
    errors.startDate = "The start date can't be after the due date.";
  }

  return errors;
}