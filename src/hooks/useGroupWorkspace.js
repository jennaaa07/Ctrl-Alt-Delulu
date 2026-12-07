import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import * as groupService from "../services/groupService";
import * as content from "../services/groupContentService";
import { DEFAULT_COMPLEXITY, DEFAULT_HOURS, computeDistribution, formatHours, needsEstimate } from "../utils/distribution"; // CHANGED

export default function useGroupWorkspace(groupId) {
  const [workspace, setWorkspace] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const taskTimer = useRef(null);

    // Resend the email for a saved invitation. Returns { sent, error }
  const resendInvitation = async (invitationId) => {
    const result = await groupService.resendInvitation(invitationId);
    await loadWorkspace(); // refresh "email sent / failed" in the Members tab
    return result;
  };
  const checkEmailSetup = () => groupService.checkEmailSetup(groupId);

  const loadWorkspace = useCallback(async () => {
    setWorkspace(await groupService.getWorkspace(groupId));
    setUpdatedAt(new Date());
  }, [groupId]);
  const loadTasks = useCallback(async () => setTasks(await content.listGroupTasks(groupId)), [groupId]);
  const loadComments = useCallback(async () => setComments(await content.listComments(groupId)), [groupId]);

  const reloadAll = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        await Promise.all([loadWorkspace(), loadTasks(), loadComments()]);
        setError("");
      } catch (err) {
        if (!silent || /access/i.test(err.message)) setError(err.message);
      } finally {
        setLoading(false);
      }
    }, [loadWorkspace, loadTasks, loadComments]
  );

  useEffect(() => {
    reloadAll(false);

    // CHANGED: wait a moment so a burst of changes (like a distribution) reloads the tasks once
    const reloadTasksSoon = () => {
      clearTimeout(taskTimer.current);
      taskTimer.current = setTimeout(() => loadTasks().catch(() => {}), 300);
    };

    const channel = supabase
      .channel(`group-${groupId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "group_tasks", filter: `group_id=eq.${groupId}` }, reloadTasksSoon)
      .on("postgres_changes", { event: "*", schema: "public", table: "group_comments", filter: `group_id=eq.${groupId}` },
        () => loadComments().catch(() => {}))
      .on("postgres_changes", { event: "*", schema: "public", table: "group_members", filter: `group_id=eq.${groupId}` },
        () => loadWorkspace().catch((err) => /access/i.test(err.message) && setError(err.message)))
      .subscribe();

    const onFocus = () => reloadAll(true);
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => document.visibilityState === "visible" && reloadAll(true), 45000);

    return () => {
      clearTimeout(taskTimer.current);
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
    await loadTasks();
  };
  const attachDocument = async (documentId) => {
    await groupService.attachDocument(groupId, documentId);
    await loadWorkspace();
  };
  const importTasks = async () => {
    const result = await groupService.importGroupTasks(groupId); // { available, imported, skipped }
    await loadTasks();
    return result;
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

  /* ---------------- CHANGED: task distribution ---------------- */

  const assignTask = async (taskId, memberId) => {
    await content.assignGroupTask(taskId, memberId);
    await loadTasks();
  };

  // fresh = true: "AI Task Distribution" (re-deal every task that has not been started)
  // fresh = false: "Rebalance" (keep owners, move tasks only if the load is clearly unfair)
  // useAi = false: skip Gemini and use default estimates
  async function runDistribution({ useAi, fresh }) {
    const people = workspace?.members || [];
    if (people.length === 0) throw new Error("This workspace has no members.");
    const nameOf = new Map(people.map((m) => [m.userId, m.name || m.email]));

    // Always start from the latest saved tasks
    const latest = await content.listGroupTasks(groupId);
    if (latest.length === 0) throw new Error("There are no shared tasks yet. Import tasks from Document Hub first.");
    if (latest.every((t) => t.status === "completed")) {
      throw new Error("Every task is already completed, so there is nothing left to distribute.");
    }

    // 1) Estimates: ask Gemini only for tasks that don't have a real estimate yet
    let aiEstimates = new Map();
    if (useAi && latest.some(needsEstimate)) {
      const list = await content.estimateEffort(groupId, true); // throws if the AI fails
      aiEstimates = new Map(list.map((e) => [e.id, e]));
    }
    const prepared = latest.map((task) => {
      if (!needsEstimate(task)) return { ...task, estimateChanged: false };
      const e = aiEstimates.get(task.id);
      if (e) return { ...task, estimatedHours: e.hours, complexity: e.complexity, estimateSource: "ai", estimateChanged: true };
      const alreadyDefault = task.estimateSource === "default" && task.estimatedHours > 0;
      return {
        ...task, estimatedHours: DEFAULT_HOURS, complexity: DEFAULT_COMPLEXITY,
        estimateSource: "default", estimateChanged: !alreadyDefault,
      };
    });

    // 2) The fair split
    const result = computeDistribution(prepared, people.map((m) => m.userId), { fresh });

    // 3) Save only what changed, in one all-or-nothing call
    const plan = [];
    for (const task of prepared) {
      const item = { taskId: task.id };
      if (task.estimateChanged) {
        item.estimatedHours = task.estimatedHours;
        item.complexity = task.complexity;
        item.estimateSource = task.estimateSource;
      }
      const newOwner = result.assign.get(task.id);
      if (newOwner && newOwner !== (task.assigneeId || null)) item.assigneeId = newOwner;
      if (Object.keys(item).length > 1) plan.push(item);
    }

    let skipped = 0;
    if (plan.length > 0) {
      const outcome = await content.applyTaskPlan(groupId, plan);
      skipped = outcome?.skipped || 0;
    }
    await loadTasks();

    const titleOf = new Map(prepared.map((t) => [t.id, t.title]));
    const aiCount = prepared.filter((t) => t.estimateChanged && t.estimateSource === "ai").length;
    const defaultCount = prepared.filter((t) => t.estimateChanged && t.estimateSource === "default").length;

    let message;
    if (result.moves.length === 0) {
      message = fresh
        ? "There were no unstarted tasks to assign."
        : "The workload is already fair, so nothing was moved.";
    } else {
      message = fresh
        ? `${result.moves.length} task${result.moves.length === 1 ? "" : "s"} assigned across ${people.length} member${people.length === 1 ? "" : "s"}.`
        : `${result.moves.length} task${result.moves.length === 1 ? "" : "s"} moved to balance the workload.`;
    }

    return {
      title: fresh ? "AI Task Distribution" : "Rebalance Tasks",
      message,
      aiEstimated: aiCount,
      defaulted: defaultCount,
      skipped,
      moves: result.moves.map((m) => ({
        title: titleOf.get(m.taskId),
        fromName: m.from ? nameOf.get(m.from) || "a former member" : "Unassigned",
        toName: nameOf.get(m.to),
      })),
      members: result.members.map((m) => ({ name: nameOf.get(m.id), count: m.count, hours: formatHours(m.hours) })),
    };
  }

  const distribute = ({ useAi = true } = {}) => runDistribution({ useAi, fresh: true });
  const rebalance = () => runDistribution({ useAi: true, fresh: false });

  return {
    workspace, tasks, comments, loading, error, updatedAt,
    reload: () => reloadAll(true),
    invite, revoke, resendInvitation, checkEmailSetup, removeMember, attachDocument, importTasks,
    addTask, updateTask, deleteTask, addComment, deleteComment,
    assignTask, distribute, rebalance, // CHANGED
  };
}