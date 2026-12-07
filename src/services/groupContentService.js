import { supabase } from "../lib/supabaseClient";

const TASK_COLUMNS =
  "id, group_id, title, description, deadline, priority, status, created_by, updated_by, updated_at, created_at, " +
  "assignee_id, assigned_at, estimated_hours, complexity, estimate_source, source_task_id"; // CHANGED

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
  assigneeId: row.assignee_id || null, // CHANGED
  assignedAt: row.assigned_at,
  estimatedHours: row.estimated_hours === null ? null : Number(row.estimated_hours),
  complexity: row.complexity,
  estimateSource: row.estimate_source,
  sourceTaskId: row.source_task_id,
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
  if (error?.code === "PGRST205" || error?.code === "42P01" || error?.code === "42703") {
    return "The Smart Task Breakdown tables are missing or out of date. Run the latest SQL migration in Supabase.";
  }
  if (error?.code === "PGRST202" || /could not find the function/i.test(msg)) {
    return "A database function is missing. Run the latest SQL migration in Supabase.";
  }
  if (/row-level security/i.test(msg)) return "You don't have permission to do that in this workspace.";
  return msg || fallback;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const PRIORITIES = ["high", "medium", "low"];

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
    priority: PRIORITIES.includes(fields.priority) ? fields.priority : "medium",
    status: "pending",
  });
  if (error) throw new Error(explain(error, "Could not add the task."));
}

export async function updateGroupTask(id, changes) {
  const { data, error } = await supabase.from("group_tasks").update(changes).eq("id", id).select("id");
  if (error) throw new Error(explain(error, "Could not update the task."));
  if (!data?.length) throw new Error("You can only change the status of tasks assigned to you (or unassigned tasks).");
}

export async function deleteGroupTask(id) {
  const { data, error } = await supabase.from("group_tasks").delete().eq("id", id).select("id");
  if (error) throw new Error(explain(error, "Could not delete the task."));
  if (!data?.length) throw new Error("Only the person who added a task, or the owner, can delete it.");
}

/* ---------------- CHANGED: assignment and AI estimates ---------------- */

// Owner only. memberId = null means "unassigned".
export async function assignGroupTask(taskId, memberId) {
  const { error } = await supabase.rpc("assign_group_task", { p_task_id: taskId, p_assignee: memberId });
  if (error) throw new Error(explain(error, "Could not reassign the task."));
}

// Owner only. Saves a whole distribution plan in one go. Returns { updated, skipped }.
export async function applyTaskPlan(groupId, plan) {
  const { data, error } = await supabase.rpc("apply_task_plan", { p_group_id: groupId, p_plan: plan });
  if (error) throw new Error(explain(error, "Could not save the task distribution."));
  return data;
}

async function readFunctionError(error) {
  try {
    const body = await error.context.json();
    if (body?.error) return body.error;
  } catch {
    /* fall through */
  }
  return error.message || "The AI estimate failed. Please try again.";
}

// Asks Gemini (through the Edge Function) how big each task is. Saves nothing.
// Returns [{ id, hours, complexity }]
export async function estimateEffort(groupId, onlyMissing = true) {
  const { data, error } = await supabase.functions.invoke("estimate-task-effort", {
    body: { groupId, onlyMissing },
  });
  if (error) throw new Error(await readFunctionError(error));
  if (data?.error) throw new Error(data.error);
  if (!Array.isArray(data?.estimates)) throw new Error("The estimator returned an unexpected response.");

  return data.estimates
    .filter((e) => e && typeof e.id === "string" && Number(e.hours) > 0 && Number(e.complexity) >= 1)
    .map((e) => ({
      id: e.id,
      hours: Math.min(40, Math.max(0.25, Number(e.hours))),
      complexity: Math.min(5, Math.max(1, Math.round(Number(e.complexity)))),
    }));
}

/* ---------------- Comments (unchanged) ---------------- */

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