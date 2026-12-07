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

// Get all workspaces belonging to the current user
export async function listMyGroups() {
  return await rpc("list_my_groups", {});
}

// Get all invitations received by the current user
export async function listMyInvitations() {
  return await rpc("my_pending_invitations", {});
}

// Accept an invitation
export async function acceptInvitation(invitation, token = null) {
  const invitationId =
    typeof invitation === "string"
      ? invitation
      : invitation?.id;

  if (!invitationId) {
    throw new Error("Invalid invitation ID.");
  }

  return await rpc("accept_invitation", {
    p_invitation_id: invitationId,
    p_token: token,
  });
}

// Get workspace details, members and tasks
export async function getWorkspace(groupId) {
  return await rpc("get_group_workspace", {
    p_group_id: groupId,
  });
}

// Create a new workspace
export async function createGroup(documentId, name) {
  return await rpc("create_group", {
    p_document_id: documentId,
    p_name: name,
  });
}

// Turns any Edge Function failure into a message that says what to fix
async function describeFunctionError(error) {
  // The function ran and answered with an error (we can read its reply)
  if (error?.context && typeof error.context.json === "function") {
    const status = error.context.status;
    try {
      const body = await error.context.json();
      if (body?.error) return body.error;
    } catch {
      /* not JSON, fall through */
    }
    if (status === 404) {
      return "The email function 'sendGroupInvitations' was not found (404). It isn't deployed in this Supabase project. Run: supabase functions deploy sendGroupInvitations";
    }
    if (status === 401) return "You aren't signed in, or your session expired. Sign out and sign in again.";
    return `The email function returned an error (HTTP ${status}). Check Supabase → Edge Functions → sendGroupInvitations → Logs.`;
  }
  // The request never got an answer
  if (error?.name === "FunctionsFetchError") {
    return "Could not reach the email function 'sendGroupInvitations'. It is probably not deployed in this Supabase project, or the browser blocked the request (CORS). Open DevTools → Network to see the status, and see the setup steps.";
  }
  return error?.message || "The email function failed for an unknown reason.";
}

// Asks the Edge Function to email these (already saved) invitations.
// Returns one result per invitation: { invitationId, sent, error }
async function sendInvitationEmails(invitationIds) {
  const { data, error } = await supabase.functions.invoke("sendGroupInvitations", { body: { invitationIds } });
  if (error) throw new Error(await describeFunctionError(error));
  if (data?.error) throw new Error(data.error);
  return data?.results || [];
}

// 1) saves the invitations, 2) asks the Edge Function to email them.
// emailSent is true ONLY when the email provider accepted the message.
export async function inviteMembers(groupId, emails) {
  const results = await rpc("invite_members", { p_group_id: groupId, p_emails: emails });

  const newIds = results.filter((r) => r.result === "invited").map((r) => r.invitationId);
  let sent = {};
  let batchError = "";

  if (newIds.length > 0) {
    try {
      sent = Object.fromEntries((await sendInvitationEmails(newIds)).map((r) => [r.invitationId, r]));
    } catch (err) {
      batchError = err.message; // the invitations are saved, only the emails failed
    }
  }

  return results.map((r) => ({
    ...r,
    emailSent: r.result === "invited" && sent[r.invitationId]?.sent === true,
    emailError: r.result === "invited" ? sent[r.invitationId]?.error || batchError || "" : "",
  }));
}

// Owner: try the email again for an invitation that is already saved (creates nothing new)
export async function resendInvitation(invitationId) {
  const [result] = await sendInvitationEmails([invitationId]);
  return result || { invitationId, sent: false, error: "The email function returned no result." };
}

// Owner: which email settings are missing on the server?
export async function checkEmailSetup(groupId) {
  const { data, error } = await supabase.functions.invoke("sendGroupInvitations", {
    body: { action: "status", groupId },
  });
  if (error) throw new Error(await describeFunctionError(error));
  if (data?.error) throw new Error(data.error);
  return data; // { provider, missing, appUrl, fromConfigured }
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