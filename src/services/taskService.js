import { supabase } from "../lib/supabaseClient";

const COLUMNS = "id, document_id, title, description, deadline, priority, status, created_at";
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const PRIORITIES = ["high", "medium", "low"];

const capitalise = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");

// Date -> "YYYY-MM-DD" in the user's own time zone
function toLocalDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Database row -> the object shape the pages and TaskItem already use
function toTask(row) {
  return {
    id: row.id,
    documentId: row.document_id,
    title: row.title,
    description: row.description || "",
    deadline: row.deadline,
    dueDate: toLocalDate(row.deadline), // "" when there is no deadline
    priority: capitalise(row.priority), // "High" | "Medium" | "Low"
    status: row.status, // "pending" | "completed"
    completed: row.status === "completed",
    createdAt: row.created_at,
    course: "",
  };
}

function explain(error, fallback) {
  const msg = error?.message || "";
  if (error?.code === "PGRST205" || error?.code === "42P01") {
    return "The 'tasks' table was not found in Supabase. Run the SQL migration first.";
  }
  if (/row-level security/i.test(msg)) {
    return "Supabase blocked this action (row-level security). Check the tasks policies.";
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
    priority: PRIORITIES.includes(d.priority) ? d.priority : "medium",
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