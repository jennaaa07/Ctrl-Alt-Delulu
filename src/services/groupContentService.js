import { supabase } from "../lib/supabaseClient";

const TASK_COLUMNS =
  "id, group_id, title, description, deadline, priority, status, created_by, updated_by, updated_at, created_at";

const toTask = (row) => ({
  id: row.id,
  groupId: row.group_id,
  title: row.title,
  description: row.description || "",
  deadline: row.deadline || "", // "YYYY-MM-DD" or ""
  priority: row.priority,
  status: row.status,
  createdBy: row.created_by,
  updatedBy: row.updated_by,
  updatedAt: row.updated_at,
  createdAt: row.created_at,
});

const toComment = (row) => ({
  id: row.id,
  userId: row.user_id,
  kind: row.kind,
  body: row.body,
  createdAt: row.created_at,
});

function explain(error, fallback) {
  const msg = error?.message || "";
  if (error?.code === "PGRST205" || error?.code === "42P01") {
    return "The Group Collaboration tables are missing. Run the SQL migration in Supabase first.";
  }
  if (/row-level security/i.test(msg)) return "You don't have permission to do that in this workspace.";
  return msg || fallback;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export async function listGroupTasks(groupId) {
  const { data, error } = await supabase.from("group_tasks").select(TASK_COLUMNS).eq("group_id", groupId);
  if (error) throw new Error(explain(error, "Could not load the shared tasks."));
  return data.map(toTask);
}

export async function addGroupTask(groupId, fields) {
  const title = (fields.title || "").trim();
  if (!title) throw new Error("Please enter a task name.");
  if (title.length > 200) throw new Error("The task name must be 200 characters or fewer.");
  if (fields.deadline && !DATE_ONLY.test(fields.deadline)) throw new Error("Please choose a valid date.");

  const { error } = await supabase.from("group_tasks").insert({
    group_id: groupId,
    title,
    deadline: fields.deadline || null,
    priority: ["high", "medium", "low"].includes(fields.priority) ? fields.priority : "medium",
    status: "pending",
  });
  if (error) throw new Error(explain(error, "Could not add the task."));
}

export async function updateGroupTask(id, changes) {
  const { data, error } = await supabase.from("group_tasks").update(changes).eq("id", id).select("id");
  if (error) throw new Error(explain(error, "Could not update the task."));
  if (!data?.length) throw new Error("Task not found, or you don't have permission to change it.");
}

export async function deleteGroupTask(id) {
  const { data, error } = await supabase.from("group_tasks").delete().eq("id", id).select("id");
  if (error) throw new Error(explain(error, "Could not delete the task."));
  if (!data?.length) throw new Error("Only the person who added a task, or the owner, can delete it.");
}

export async function listComments(groupId) {
  const { data, error } = await supabase
    .from("group_comments")
    .select("id, user_id, kind, body, created_at")
    .eq("group_id", groupId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(explain(error, "Could not load the discussion."));
  return data.map(toComment);
}

export async function addComment(groupId, kind, body) {
  const text = (body || "").trim();
  if (!text) throw new Error("Please write something first.");
  if (text.length > 2000) throw new Error("Please keep it under 2000 characters.");
  const { error } = await supabase
    .from("group_comments")
    .insert({ group_id: groupId, kind: kind === "note" ? "note" : "comment", body: text });
  if (error) throw new Error(explain(error, "Could not post your message."));
}

export async function deleteComment(id) {
  const { data, error } = await supabase.from("group_comments").delete().eq("id", id).select("id");
  if (error) throw new Error(explain(error, "Could not delete the message."));
  if (!data?.length) throw new Error("Only the author, or the owner, can delete this message.");
}