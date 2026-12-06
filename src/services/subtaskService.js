import { supabase } from "../lib/supabaseClient";

const COLUMNS = "id, task_id, title, completed, position, created_at";

const toSubtask = (row) => ({
  id: row.id,
  taskId: row.task_id,
  title: row.title,
  completed: row.completed,
  position: row.position,
  createdAt: row.created_at,
});

function explain(error, fallback) {
  const msg = error?.message || "";
  if (error?.code === "PGRST205" || error?.code === "42P01") {
    return "The 'subtasks' table was not found in Supabase. Run the Deadline Calendar SQL migration first.";
  }
  if (/row-level security/i.test(msg)) return "Supabase blocked this action (row-level security).";
  return msg || fallback;
}

// All subtasks of the signed-in user (row-level security filters them)
export async function listSubtasks() {
  const { data, error } = await supabase
    .from("subtasks")
    .select(COLUMNS)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(explain(error, "Could not load subtasks."));
  return data.map(toSubtask);
}

export async function addSubtasks(taskId, titles, startPosition = 0) {
  const rows = titles
    .map((t) => t.trim())
    .filter(Boolean)
    .map((title, i) => ({ task_id: taskId, title: title.slice(0, 200), position: startPosition + i }));
  if (rows.length === 0) return [];
  const { data, error } = await supabase.from("subtasks").insert(rows).select(COLUMNS);
  if (error) throw new Error(explain(error, "Could not add the subtask."));
  return data.map(toSubtask);
}

// changes: { title } and/or { completed }
export async function updateSubtask(id, changes) {
  const payload = {};
  if ("title" in changes) {
    const title = (changes.title || "").trim();
    if (!title) throw new Error("A subtask can't be empty.");
    if (title.length > 200) throw new Error("A subtask must be 200 characters or fewer.");
    payload.title = title;
  }
  if ("completed" in changes) payload.completed = Boolean(changes.completed);

  const { data, error } = await supabase.from("subtasks").update(payload).eq("id", id).select(COLUMNS);
  if (error) throw new Error(explain(error, "Could not update the subtask."));
  if (!data?.length) throw new Error("Subtask not found.");
  return toSubtask(data[0]);
}

export async function deleteSubtask(id) {
  const { data, error } = await supabase.from("subtasks").delete().eq("id", id).select("id");
  if (error) throw new Error(explain(error, "Could not delete the subtask."));
  if (!data?.length) throw new Error("Subtask not found.");
}