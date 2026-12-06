import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Avatar from "../components/collab/Avatar";
import InviteModal from "../components/collab/InviteModal";
import MemberList from "../components/collab/MemberList";
import TaskBoard from "../components/collab/TaskBoard";
import CommentsPanel from "../components/collab/CommentsPanel";
import { ResultView } from "../page/AnalysisResult"; // the same requirements view you already have
import useGroupWorkspace from "../hooks/useGroupWorkspace";
import { useAuth } from "../context/AuthContext";
import { readStoredAnalysis } from "../utils/analysisParser";
import * as groupService from "../services/groupService";
import "../collab.css";

const TABS = [
  ["requirements", "📋 Requirements"],
  ["tasks", "✅ Tasks & progress"],
  ["discussion", "💬 Discussion"],
  ["members", "👥 Members"],
];

export default function GroupWorkspace() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const ws = useGroupWorkspace(groupId);

  const [tab, setTab] = useState("requirements");
  const [showInvite, setShowInvite] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const { workspace } = ws;
  const members = useMemo(() => workspace?.members || [], [workspace]);
  const memberById = useMemo(() => new Map(members.map((m) => [m.userId, m])), [members]);
  const isOwner = workspace?.myRole === "owner";

  const analysis = useMemo(
    () => (workspace ? readStoredAnalysis({ analysis_result: workspace.assignment.analysisResult }) : null),
    [workspace]
  );

  // Add "updated by <name>" to each task
  const tasks = useMemo(
    () => ws.tasks.map((t) => ({ ...t, updatedByName: memberById.get(t.updatedBy)?.name || "" })),
    [ws.tasks, memberById]
  );
  const done = tasks.filter((t) => t.status === "completed").length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  // Runs an action and shows a success or error message. Returns true if it worked.
  async function run(action, successText) {
    try {
      await action();
      if (successText) setNotice({ type: "success", text: successText });
      return true;
    } catch (err) {
      setNotice({ type: "error", text: err.message });
      return false;
    }
  }

  async function copyLink(invitation) {
    try {
      const link = await groupService.getInviteLink(invitation.id);
      try {
        await navigator.clipboard.writeText(link);
        setNotice({ type: "success", text: `Invite link copied. Send it to ${invitation.email}.` });
      } catch {
        setNotice({ type: "success", text: `Copy this link and send it to ${invitation.email}: ${link}` });
      }
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  }

  if (ws.loading && !workspace) {
    return <div className="cb-page"><p className="muted">Loading workspace…</p></div>;
  }

  if (ws.error && !workspace) {
    return (
      <div className="cb-page">
        <Link to="/collaboration" className="btn secondary">← Back to Group Collaboration</Link>
        <div className="card cb-denied">
          <div style={{ fontSize: "2.2rem" }}>🔒</div>
          <h2>Workspace unavailable</h2>
          <p className="muted">{ws.error}</p>
        </div>
      </div>
    );
  }

  if (!workspace) return null;

  return (
    <div className="cb-page">
      <div className="cb-topbar">
        <Link to="/collaboration" className="btn secondary">← Back to Group Collaboration</Link>
        <div className="cb-topbar-right">
          <span className="muted small">
            {ws.updatedAt ? `Updated ${ws.updatedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : ""}
          </span>
          <button className="btn secondary small" onClick={ws.reload}>↻ Refresh</button>
        </div>
      </div>

      {notice && <div className={`cb-notice ${notice.type}`} role="status" aria-live="polite">{notice.text}</div>}
      {ws.error && <div className="banner error"><span>{ws.error}</span></div>}

      <div className="an-hero cb-hero">
        <div className="an-hero-icon">👥</div>
        <div className="an-hero-text">
          <h1>{workspace.group.name}</h1>
          <p>📄 {workspace.assignment.name}</p>
          <div className="cb-avatars">
            {members.slice(0, 6).map((m) => (
              <span key={m.userId} title={m.name || m.email}><Avatar name={m.name} email={m.email} url={m.avatarUrl} size={30} /></span>
            ))}
            {members.length > 6 && <span className="cb-more">+{members.length - 6}</span>}
            <span className="cb-hero-count">{members.length} member{members.length === 1 ? "" : "s"}</span>
          </div>
        </div>
        {isOwner && (
          <button className="btn cb-hero-btn" onClick={() => setShowInvite(true)}>+ Invite groupmates</button>
        )}
      </div>

      <div className="card cb-progress">
        <div className="cb-progress-top">
          <strong>Group progress</strong>
          <span className="muted">{tasks.length ? `${done} of ${tasks.length} tasks done (${percent}%)` : "No shared tasks yet"}</span>
        </div>
        <div className="dc-progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Group progress">
          <div className="dc-progress-bar" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="tabs" role="tablist" style={{ margin: 0 }}>
        {TABS.map(([value, label]) => (
          <button key={value} role="tab" aria-selected={tab === value} className={`tab ${tab === value ? "active" : ""}`} onClick={() => setTab(value)}>
            {label}
            {value === "members" && isOwner && workspace.invitations.some((i) => i.status === "pending") && " ●"}
          </button>
        ))}
      </div>

      {tab === "requirements" &&
        (analysis ? (
          <ResultView doc={{ file_name: workspace.assignment.name, category: workspace.assignment.category }} analysis={analysis} />
        ) : (
          <div className="card cb-denied">
            <p className="muted">The analysis for this assignment isn't available right now.</p>
          </div>
        ))}

      {tab === "tasks" && (
        <TaskBoard
          tasks={tasks}
          isOwner={isOwner}
          myUserId={user?.id}
          onAdd={(fields) => run(() => ws.addTask(fields), "Task added.")}
          onUpdate={(id, changes) => run(() => ws.updateTask(id, changes))}
          onDelete={(task) => run(() => ws.deleteTask(task.id), "Task deleted.")}
          onImport={async () => {
            let count = 0;
            const ok = await run(async () => { count = await ws.importTasks(); });
            if (ok) setNotice({ type: "success", text: count > 0 ? `${count} task${count === 1 ? "" : "s"} imported.` : "Nothing new to import." });
          }}
        />
      )}

      {tab === "discussion" && (
        <CommentsPanel
          comments={ws.comments}
          memberById={memberById}
          isOwner={isOwner}
          myUserId={user?.id}
          onAdd={(kind, text) => run(() => ws.addComment(kind, text), kind === "note" ? "Note added." : "Comment posted.")}
          onDelete={(c) => run(() => ws.deleteComment(c.id), "Deleted.")}
        />
      )}

      {tab === "members" && (
        <MemberList
          members={members}
          invitations={workspace.invitations}
          isOwner={isOwner}
          myUserId={user?.id}
          onInvite={() => setShowInvite(true)}
          onRemove={(m) => run(() => ws.removeMember(m.userId), `${m.name || m.email} was removed.`)}
          onRevoke={(inv) => run(() => ws.revoke(inv.id), "Invitation cancelled.")}
          onCopyLink={copyLink}
          onLeave={async () => {
            const ok = await run(() => groupService.removeMember(groupId, user.id));
            if (ok) navigate("/collaboration");
          }}
          onDeleteGroup={async () => {
            const ok = await run(() => groupService.deleteGroup(groupId));
            if (ok) navigate("/collaboration");
          }}
        />
      )}

      {showInvite && (
        <InviteModal
          groupName={workspace.group.name}
          onSend={async (emails) => {
            const results = await ws.invite(emails);
            const sent = results.filter((r) => r.result === "invited" && r.emailSent).length;
            const saved = results.filter((r) => r.result === "invited").length;
            if (saved > 0) {
              setNotice({
                type: sent === saved ? "success" : "error",
                text: sent === saved
                  ? `${sent} invitation${sent === 1 ? "" : "s"} sent. They're pending until accepted.`
                  : `${saved} invitation${saved === 1 ? "" : "s"} saved, but ${saved - sent} email${saved - sent === 1 ? "" : "s"} couldn't be sent. See the Members tab.`,
              });
            }
            return results;
          }}
          onClose={() => setShowInvite(false)}
        />
      )}
    </div>
  );
}