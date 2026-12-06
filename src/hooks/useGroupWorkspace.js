import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import * as groupService from "../services/groupService";
import * as content from "../services/groupContentService";

export default function useGroupWorkspace(groupId) {
  const [workspace, setWorkspace] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

  const loadWorkspace = useCallback(async () => {
    setWorkspace(await groupService.getWorkspace(groupId));
    setUpdatedAt(new Date());
  }, [groupId]);
  const loadTasks = useCallback(async () => setTasks(await content.listGroupTasks(groupId)), [groupId]);
  const loadComments = useCallback(async () => setComments(await content.listComments(groupId)), [groupId]);

  // silent = a background refresh that shouldn't flash the loading screen
  const reloadAll = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        await Promise.all([loadWorkspace(), loadTasks(), loadComments()]);
        setError("");
      } catch (err) {
        // A failed background refresh keeps what is on screen, unless access was lost
        if (!silent || /access/i.test(err.message)) setError(err.message);
      } finally {
        setLoading(false);
      }
    }, [loadWorkspace, loadTasks, loadComments]
  );

  useEffect(() => {
    reloadAll(false);

    // Live updates: when anyone changes a task, comment or the member list, reload that part
    const channel = supabase
      .channel(`group-${groupId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "group_tasks", filter: `group_id=eq.${groupId}` },
        () => loadTasks().catch(() => {}))
      .on("postgres_changes", { event: "*", schema: "public", table: "group_comments", filter: `group_id=eq.${groupId}` },
        () => loadComments().catch(() => {}))
      .on("postgres_changes", { event: "*", schema: "public", table: "group_members", filter: `group_id=eq.${groupId}` },
        () => loadWorkspace().catch((err) => /access/i.test(err.message) && setError(err.message)))
      .subscribe();

    const onFocus = () => reloadAll(true);
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => document.visibilityState === "visible" && reloadAll(true), 45000);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, [groupId, reloadAll, loadTasks, loadComments, loadWorkspace]);

  // Every action below THROWS on failure so the page can show the message
  const invite = async (emails) => {
    const results = await groupService.inviteMembers(groupId, emails);
    await loadWorkspace();
    return results;
  };
  const revoke = async (invitationId) => {
    await groupService.revokeInvitation(invitationId);
    await loadWorkspace();
  };
  const removeMember = async (userId) => {
    await groupService.removeMember(groupId, userId);
    await loadWorkspace();
  };
  const importTasks = async () => {
    const count = await groupService.importGroupTasks(groupId);
    await loadTasks();
    return count;
  };
  const addTask = async (fields) => {
    await content.addGroupTask(groupId, fields);
    await loadTasks();
  };
  const updateTask = async (id, changes) => {
    await content.updateGroupTask(id, changes);
    await loadTasks();
  };
  const deleteTask = async (id) => {
    await content.deleteGroupTask(id);
    await loadTasks();
  };
  const addComment = async (kind, body) => {
    await content.addComment(groupId, kind, body);
    await loadComments();
  };
  const deleteComment = async (id) => {
    await content.deleteComment(id);
    await loadComments();
  };

  return {
    workspace, tasks, comments, loading, error, updatedAt,
    reload: () => reloadAll(true),
    invite, revoke, removeMember, importTasks, addTask, updateTask, deleteTask, addComment, deleteComment,
  };
}