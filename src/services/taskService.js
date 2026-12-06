import { supabase } from "../lib/supabaseClient";
import { calculatePriority } from "../utils/priority"; // CHANGED
import { TASK_CATEGORIES, TASK_STATUSES, REMINDERS } from "../constants/taskOptions"; // CHANGED

const COLUMNS =
  "id, document_id, title, description, deadline, priority, priority_is_manual, status, created_at, start_date, category, reminder"; // CHANGED
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const PRIORITIES = ["high", "medium", "low"];

const capitalise = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");

// CHANGED: the calendar date we stored ("YYYY-MM-DD"). Deadlines are saved at 12:00 UTC, so the
// UTC date is exactly the date the user meant, in every time zone.
function toCalendarDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

// Database row -> the object shape the pages already use
function toTask(row) {
  const dueDate = toCalendarDate(row.deadline);
  const isManual = row.priority_is_manual === true;
  // CHANGED: a manual priority is kept as saved. An automatic one is always worked out from the deadline.
  const effectivePriority = isManual ? row.priority : calculatePriority(dueDate);

  return {
    id: row.id,
    documentId: row.document_id,
    title: row.title,
    description: row.description || "",
    deadline: row.deadline,
    dueDate, // "" when there is no deadline
    priority: capitalise(effectivePriority), // "High" | "Medium" | "Low"
    storedPriority: row.priority, // CHANGED: what is saved in the database right now
    priorityIsManual: isManual, // CHANGED
    startDate: row.start_date || "", // CHANGED
    category: row.category || "University", // CHANGED
    reminder: row.reminder || "none", // CHANGED
    status: row.status,
    completed: row.status === "completed",
    createdAt: row.created_at,
    course: "",
  };
}

function explain(error, fallback) {
  const msg = error?.message || "";
  if (error?.code === "42703" || /priority_is_manual/i.test(msg)) {
    return "The 'priority_is_manual' column is missing. Run the priority SQL migration in Supabase first.";
  }
  // CHANGED: new messages
  if (error?.code === "23505") {
    return "Another task for this document already has that title. Please choose a different one.";
  }
  if (error?.code === "23514") {
    return "One of the values isn't allowed (title: 1–200 characters, description: up to 2000).";
  }
  if (/row-level security/i.test(msg)) {
    return "Supabase blocked this action (row-level security). Check the tasks policies.";
  }
  if (error?.code === "42501" || /permission denied/i.test(msg)) {
    return "Supabase doesn't allow editing these fields. Re-run the 'Privileges' section of the tasks migration.";
  }
  return msg || fallback;
}

/* ---------------- Reading and changing saved tasks ---------------- */

export async function listTasks() {
  // Row-level security returns ONLY the signed-in user's tasks
  const { data, error } = await supabase
    .from("tasks")
    .select(COLUMNS)
    .order("created_at", { ascending: false });
  if (error) throw new Error(explain(error, "Could not load your tasks."));
  return data.map(toTask);
}

// Saves the tasks the user ticked. Returns { added, skipped }.
// "skipped" = tasks that already existed for this document (duplicates are ignored).
export async function saveTasks(documentId, drafts) {
  const rows = drafts.map((d) => ({
    document_id: documentId,
    title: d.title.trim(),
    description: d.description?.trim() || null,
    // Date-only deadlines are stored at 12:00 UTC so the same calendar day shows in nearly every time zone
    deadline: d.deadline && DATE_ONLY.test(d.deadline) ? `${d.deadline}T12:00:00Z` : null,
        // CHANGED: automatic priority from the deadline (Gemini's suggestion is no longer used)
    priority: calculatePriority(d.deadline),
    priority_is_manual: false,
    status: "pending",
    // user_id is filled in by the database from the signed-in session
  }));

  const { data, error } = await supabase
    .from("tasks")
    .upsert(rows, { onConflict: "document_id,dedupe_key", ignoreDuplicates: true })
    .select(COLUMNS);
  if (error) throw new Error(explain(error, "Could not save the tasks."));

  const added = (data || []).map(toTask);
  return { added, skipped: rows.length - added.length };
}

export async function updateTaskStatus(id, status) {
  const { data, error } = await supabase.from("tasks").update({ status }).eq("id", id).select("id");
  if (error) throw new Error(explain(error, "Could not update the task."));
  if (!data?.length) throw new Error("Task not found.");
}

// CHANGED: edits the title, description and/or deadline of ONE task.
// `changes` can contain: title (string), description (string), deadline ("YYYY-MM-DD" or null).
// Only the fields present in `changes` are updated.
export async function updateTask(id, changes) {
  const payload = {};

  if ("title" in changes) {
    const title = (changes.title || "").trim();
    if (!title) throw new Error("The task title can't be empty.");
    if (title.length > 200) throw new Error("The task title must be 200 characters or fewer.");
    payload.title = title;
  }

  if ("description" in changes) {
    const description = (changes.description || "").trim();
    if (description.length > 2000) throw new Error("The description must be 2000 characters or fewer.");
    payload.description = description || null; // empty text is stored as "no description"
  }

  if ("deadline" in changes) {
    if (changes.deadline && !DATE_ONLY.test(changes.deadline)) {
      throw new Error("Please choose a valid deadline date.");
    }
        // CHANGED: a new deadline means a new automatic priority, and the manual choice is cleared
    payload.priority = calculatePriority(changes.deadline || null);
    payload.priority_is_manual = false;
    // Same rule as when tasks are created: date-only, stored at 12:00 UTC. null = Not specified
    payload.deadline = changes.deadline ? `${changes.deadline}T12:00:00Z` : null;
  }

  if (Object.keys(payload).length === 0) throw new Error("Nothing to update.");

  // .eq("id", id) selects ONE existing row. Row-level security makes the database
  // ignore the row if it isn't the signed-in user's, so `data` comes back empty.
  const { data, error } = await supabase.from("tasks").update(payload).eq("id", id).select(COLUMNS);
  if (error) throw new Error(explain(error, "Could not save your changes."));
  if (!data?.length) throw new Error("Task not found, or you don't have permission to edit it.");

  return toTask(data[0]);
}

// Sets the priority of ONE task by hand ("high", "medium" or "low")
export async function updateTaskPriority(id, priority) {
  if (!PRIORITIES.includes(priority)) {
    throw new Error("Priority must be High, Medium or Low.");
  }

  const { data, error } = await supabase
    .from("tasks")
    .update({ priority, priority_is_manual: true }) // CHANGED: remember that the user chose it
    .eq("id", id)
    .select(COLUMNS);
  if (error) throw new Error(explain(error, "Could not change the priority."));
  if (!data?.length) throw new Error("Task not found, or you don't have permission to change it.");

  return toTask(data[0]);
}

// CHANGED: saves up-to-date AUTOMATIC priorities for a list of tasks.
// `.eq("priority_is_manual", false)` guarantees a manual choice can never be overwritten, even in a race.
export async function syncAutoPriority(priority, ids) {
  if (!ids.length) return;
  const { error } = await supabase
    .from("tasks")
    .update({ priority })
    .in("id", ids)
    .eq("priority_is_manual", false);
  if (error) throw new Error(explain(error, "Could not refresh automatic priorities."));
}

export async function deleteTask(id) {
  const { data, error } = await supabase.from("tasks").delete().eq("id", id).select("id");
  if (error) throw new Error(explain(error, "Could not delete the task."));
  if (!data?.length) throw new Error("Task not found.");
}

/* ---------------- Asking the AI for suggestions (saves nothing) ---------------- */

const extractionsInFlight = new Map(); // documentId -> request currently running

// One request per document at a time, so double clicks or React's dev double-run can't cost two AI calls
export function extractTasksFromDocument(documentId) {
  if (extractionsInFlight.has(documentId)) return extractionsInFlight.get(documentId);
  const request = requestExtraction(documentId).finally(() => extractionsInFlight.delete(documentId));
  extractionsInFlight.set(documentId, request);
  return request;
}

async function requestExtraction(documentId) {
  const { data, error } = await supabase.functions.invoke("extract-tasks", { body: { documentId } });
  if (error) throw new Error(await readFunctionError(error));
  if (data?.error) throw new Error(data.error);
  if (!Array.isArray(data?.tasks)) throw new Error("The task generator returned an unexpected response.");

  // The server already validated these. We check again before showing anything.
  return data.tasks.map(cleanSuggestion).filter(Boolean);
}

function cleanSuggestion(t) {
  if (!t || typeof t.title !== "string" || !t.title.trim()) return null;
  return {
    title: t.title.trim().slice(0, 200),
    description: typeof t.description === "string" ? t.description.trim().slice(0, 1000) : "",
    deadline: typeof t.deadline === "string" && DATE_ONLY.test(t.deadline) ? t.deadline : null,
    priority: PRIORITIES.includes(t.priority) ? t.priority : "medium",
  };
}

async function readFunctionError(error) {
  try {
    const body = await error.context.json(); // the function's own error message
    if (body?.error) return body.error;
  } catch {
    /* fall through */
  }
  return error.message || "Could not generate tasks. Please try again.";
}

// CHANGED: creates a task by hand (not from a document)
export async function createTask(fields) {
  const title = (fields.title || "").trim();
  if (!title) throw new Error("Please enter a task name.");
  if (!DATE_ONLY.test(fields.dueDate || "")) throw new Error("Please choose a valid due date.");
  if (fields.startDate && !DATE_ONLY.test(fields.startDate)) throw new Error("Please choose a valid start date.");
  if (fields.startDate && fields.startDate > fields.dueDate) throw new Error("The start date can't be after the due date.");
  if (!TASK_CATEGORIES.includes(fields.category)) throw new Error("Please choose a valid category.");
  if (!TASK_STATUSES.some((s) => s.value === fields.status)) throw new Error("Please choose a valid status.");
  if (!REMINDERS.some((r) => r.value === fields.reminder)) throw new Error("Please choose a valid reminder.");

  const isAuto = fields.priority === "auto";
  if (!isAuto && !PRIORITIES.includes(fields.priority)) throw new Error("Please choose a valid priority.");

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      document_id: null, // a manual task belongs to no document
      title,
      description: (fields.description || "").trim() || null,
      start_date: fields.startDate || null,
      deadline: `${fields.dueDate}T12:00:00Z`, // date-only, stored at 12:00 UTC like every other task
      // "Automatic" uses your deadline rule. A chosen priority is remembered as manual.
      priority: isAuto ? calculatePriority(fields.dueDate) : fields.priority,
      priority_is_manual: !isAuto,
      status: fields.status,
      category: fields.category,
      reminder: fields.reminder,
      // user_id is filled in by the database from the signed-in session
    })
    .select(COLUMNS)
    .single();
  if (error) throw new Error(explain(error, "Could not create the task."));
  return toTask(data);
}

// CHANGED: updates several fields of ONE task. `changes` holds only what the user changed:
// title, description, startDate, dueDate, priority ("auto"|"high"|"medium"|"low"), status, category, reminder.
// `current` is the task as shown now (used to check the start date against the due date).
export async function updateTaskDetails(id, changes, current) {
  const payload = {};

  if ("title" in changes) {
    const title = (changes.title || "").trim();
    if (!title) throw new Error("The task name can't be empty.");
    if (title.length > 200) throw new Error("The task name must be 200 characters or fewer.");
    payload.title = title;
  }
  if ("description" in changes) {
    const description = (changes.description || "").trim();
    if (description.length > 2000) throw new Error("The description must be 2000 characters or fewer.");
    payload.description = description || null;
  }
  if ("category" in changes) {
    if (!TASK_CATEGORIES.includes(changes.category)) throw new Error("Please choose a valid category.");
    payload.category = changes.category;
  }
  if ("status" in changes) {
    if (!TASK_STATUSES.some((s) => s.value === changes.status)) throw new Error("Please choose a valid status.");
    payload.status = changes.status;
  }
  if ("reminder" in changes) {
    if (!REMINDERS.some((r) => r.value === changes.reminder)) throw new Error("Please choose a valid reminder.");
    payload.reminder = changes.reminder;
  }

  const dueDate = "dueDate" in changes ? changes.dueDate : current.dueDate;
  const startDate = "startDate" in changes ? changes.startDate : current.startDate;

  if ("dueDate" in changes) {
    if (!DATE_ONLY.test(changes.dueDate || "")) throw new Error("Please choose a valid due date.");
    payload.deadline = `${changes.dueDate}T12:00:00Z`;
  }
  if ("startDate" in changes) {
    if (changes.startDate && !DATE_ONLY.test(changes.startDate)) throw new Error("Please choose a valid start date.");
    payload.start_date = changes.startDate || null;
  }
  if (startDate && dueDate && startDate > dueDate) throw new Error("The start date can't be after the due date.");

  // Priority: a chosen value wins. Otherwise a new due date recalculates it (your existing rule).
  if ("priority" in changes) {
    if (changes.priority === "auto") {
      payload.priority = calculatePriority(dueDate || null);
      payload.priority_is_manual = false;
    } else if (PRIORITIES.includes(changes.priority)) {
      payload.priority = changes.priority;
      payload.priority_is_manual = true;
    } else {
      throw new Error("Please choose a valid priority.");
    }
  } else if ("dueDate" in changes) {
    payload.priority = calculatePriority(dueDate);
    payload.priority_is_manual = false;
  }

  if (Object.keys(payload).length === 0) throw new Error("Nothing to update.");

  const { data, error } = await supabase.from("tasks").update(payload).eq("id", id).select(COLUMNS);
  if (error) throw new Error(explain(error, "Could not save your changes."));
  if (!data?.length) throw new Error("Task not found, or you don't have permission to edit it.");
  return toTask(data[0]);
}