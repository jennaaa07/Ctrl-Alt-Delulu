import { supabase } from "../lib/supabaseClient";

function explain(error, fallback) {
  const msg = error?.message || "";
  if (error?.code === "PGRST202" || error?.code === "42883" || /could not find the function/i.test(msg)) {
    return "The Smart Task Breakdown database setup is missing. Run the SQL migration in Supabase first.";
  }
  if (error?.code === "23505") return "A workspace already exists for this document.";
  return msg || fallback; 
}

async function rpc(name, args) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(explain(error, "Something went wrong."));
  return data;
}

async function readFunctionError(error) {
  try {
    const body = await error.context.json();
    if (body?.error) return body.error;
  } catch {
  }
  return error.message || "Could not send the invitation emails.";
}

export const listMyGroups = () => rpc("list_my_groups");
export const listMyInvitations = () => rpc("my_pending_invitations");
export const createGroup = ({ name, assignmentName, description, documentId, requestId }) =>
  rpc("create_group", {
    p_name: name,
    p_assignment_name: assignmentName,
    p_description: description || null,
    p_document_id: documentId || null,
    p_request_id: requestId,
  });

export const attachDocument = (groupId, documentId) =>
  rpc("attach_group_document", { p_group_id: groupId, p_document_id: documentId });
export const getWorkspace = (groupId) => rpc("get_group_workspace", { p_group_id: groupId });
export const previewInvitation = (token) => rpc("preview_invitation", { p_token: token });
export const acceptInvitation = ({ id = null, token = null }) =>
  rpc("accept_invitation", { p_invitation_id: id, p_token: token });
export const declineInvitation = (id) => rpc("decline_invitation", { p_invitation_id: id });
export const revokeInvitation = (id) => rpc("revoke_invitation", { p_invitation_id: id });
export const importGroupTasks = (groupId) => rpc("import_group_tasks", { p_group_id: groupId });

export async function getInviteLink(invitationId) {
  const token = await rpc("get_invitation_token", { p_invitation_id: invitationId });
  return `${window.location.origin}/collaboration?invite=${token}`;
}

export async function inviteMembers(groupId, emails) {
  const results = await rpc("invite_members", { p_group_id: groupId, p_emails: emails });

  const ids = results.filter((r) => r.result === "invited").map((r) => r.invitationId);
  let emailResults = {};
  let batchError = "";

  if (ids.length > 0) {
    const { data, error } = await supabase.functions.invoke("send-group-invitations", {
      body: { invitationIds: ids },
    });
    if (error) batchError = await readFunctionError(error);
    else emailResults = Object.fromEntries((data?.results || []).map((r) => [r.invitationId, r]));
  }

  return results.map((r) => ({
    ...r,
    emailSent: emailResults[r.invitationId]?.sent === true,
    emailError: r.result === "invited" ? emailResults[r.invitationId]?.error || batchError : "",
  }));
}

export async function removeMember(groupId, userId) {
  const { data, error } = await supabase
    .from("group_members")
    .delete()
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .select("user_id");
  if (error) throw new Error(explain(error, "Could not remove the member."));
  if (!data?.length) throw new Error("You don't have permission to do that.");
}

export async function deleteGroup(groupId) {
  const { data, error } = await supabase.from("groups").delete().eq("id", groupId).select("id");
  if (error) throw new Error(explain(error, "Could not delete the workspace."));
  if (!data?.length) throw new Error("Only the owner can delete the workspace.");
}