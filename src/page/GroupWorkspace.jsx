import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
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
import PageHeader from "../components/PageHeader";
import WorkloadDashboard from "../components/collab/WorkloadDashboard"; // CHANGED
import "../collab.css";

const TABS = [
  ["requirements", "📋 Requirements"],
  ["tasks", "✅ Tasks & progress"],
  ["discussion", "💬 Discussion"],
  ["members", "👥 Members"],
];

export default function GroupWorkspace({ documents = [] }) { // CHANGED: documents prop
  const { groupId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const justCreated = location.state?.created === true; // CHANGED
  const ws = useGroupWorkspace(groupId);

  // CHANGED: right after creating, open the Members tab and show a success message
  const [tab, setTab] = useState(justCreated ? "members" : "requirements");
  const [showInvite, setShowInvite] = useState(false);
  const [notice, setNotice] = useState(
    justCreated ? { type: "success", text: "Workspace created! Invite your groupmates with their Gmail addresses." } : null
  );

  // CHANGED: forget the "created" flag so a page refresh doesn't repeat the message
  useEffect(() => {
    if (justCreated) navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const { workspace } = ws;
  const members = useMemo(() => workspace?.members || [], [workspace]);
  const memberById = useMemo(() => new Map(members.map((m) => [m.userId, m])), [members]);
  const isOwner = workspace?.myRole === "owner";
  const hasDocument = Boolean(workspace?.assignment.documentId);

  const analysis = useMemo(
    () => (workspace ? readStoredAnalysis({ analysis_result: workspace.assignment.analysisResult }) : null),
    [workspace]
  );

  const tasks = useMemo(
    () => ws.tasks.map((t) => ({ ...t, updatedByName: memberById.get(t.updatedBy)?.name || "" })),
    [ws.tasks, memberById]
  );
  const done = tasks.filter((t) => t.status === "completed").length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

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
        <Link to="/collaboration" className="btn secondary">← Back to Smart Task Breakdown</Link>
        <div className="card cb-denied">
          <div style={{ fontSize: "2.2rem" }}>🔒</div>
          <h2>Workspace unavailable</h2>
          <p className="muted">{ws.error}</p>
        </div>
      </div>
    );
  }

  if (!workspace) return null;

  const { assignment } = workspace;

  return (
    <div className="cb-page">
      <div className="cb-topbar">
        <Link to="/collaboration" className="btn secondary">← Back to Smart Task Breakdown</Link>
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
          <p>📄 {assignment.name}</p>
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

      {/* CHANGED: assignment details, always visible */}
      <section className="card cb-assignment">
        <h2>Assignment details</h2>
        <div><strong>{assignment.name}</strong></div>
        {assignment.description ? (
          <p className="cb-desc">{assignment.description}</p>
        ) : (
          <p className="muted">No description added.</p>
        )}
        <p className="muted small">
          {hasDocument ? `📎 Analysed document shared: ${assignment.documentName}` : "No analysed document attached yet."}
        </p>
      </section>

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
          <ResultView
            doc={{ file_name: assignment.documentName || assignment.name, category: assignment.category }}
            analysis={analysis}
          />
        ) : (
          // CHANGED: workspaces can exist without an analysed document
          <div className="card cb-denied">
            <div style={{ fontSize: "2rem" }}>📋</div>
            <h2>No analysed requirements yet</h2>
            {isOwner ? (
              <AttachDocument
                documents={documents}
                onAttach={(documentId) => run(() => ws.attachDocument(documentId), "Document attached. Everyone can now see its analysis.")}
              />
            ) : (
              <p className="muted">The owner hasn't shared an analysed document yet.</p>
            )}
          </div>
        ))}

            {tab === "tasks" && (
        <>
          {/* CHANGED: everyone sees everyone's workload */}
          <WorkloadDashboard tasks={tasks} members={members} />

          <TaskBoard
            tasks={tasks}
            members={members}
            isOwner={isOwner}
            canImport={isOwner && hasDocument}
            myUserId={user?.id}
            onAdd={(fields) => run(() => ws.addTask(fields), "Task added.")}
            onUpdate={(id, changes) => run(() => ws.updateTask(id, changes))}
            onDelete={(task) => run(() => ws.deleteTask(task.id), "Task deleted.")}
            onAssign={(taskId, memberId) => run(() => ws.assignTask(taskId, memberId), "Task reassigned.")}
            onImport={async () => {
              let result = null;
              const ok = await run(async () => { result = await ws.importTasks(); });
              if (!ok || !result) return;
              if (result.available === 0) {
                setNotice({ type: "error", text: "No extracted tasks found for this document. Open My Documents, click Extract tasks, then import again." });
              } else if (result.imported === 0) {
                setNotice({ type: "success", text: `All ${result.available} tasks are already in this workspace.` });
              } else {
                setNotice({
                  type: "success",
                  text: `${result.imported} task${result.imported === 1 ? "" : "s"} imported${result.skipped ? ` (${result.skipped} already there)` : ""}. Use AI Task Distribution to share them out.`,
                });
              }
            }}
            onDistribute={async (options) => {
              try {
                const report = await ws.distribute(options);
                setNotice({ type: "success", text: report.message });
                return report;
              } catch (err) {
                setNotice({
                  type: "error",
                  text: options?.useAi === false ? err.message : `${err.message} You can try again, or use "Distribute evenly (no AI)".`,
                });
                return null;
              }
            }}
            onRebalance={async () => {
              try {
                const report = await ws.rebalance();
                setNotice({ type: "success", text: report.message });
                return report;
              } catch (err) {
                setNotice({ type: "error", text: err.message });
                return null;
              }
            }}
          />
        </>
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

                    onResend={async (inv) => {
            try {
              const result = await ws.resendInvitation(inv.id);
              setNotice(
                result.sent
                  ? { type: "success", text: `The email to ${inv.email} was accepted by the email provider. Ask them to check their inbox (and spam).` }
                  : { type: "error", text: `The email to ${inv.email} was not sent: ${result.error}` }
              );
            } catch (err) {
              setNotice({ type: "error", text: err.message });
            }
          }}
          onCheckEmail={async () => {
            try {
              const s = await ws.checkEmailSetup();
              setNotice(
                s.missing.length === 0
                  ? { type: "success", text: `Email settings found (provider: ${s.provider}). Invitation links point to ${s.appUrl}. Sending still needs the provider to accept your sender address.` }
                  : { type: "error", text: `Email isn't fully set up. Missing: ${s.missing.join(", ")}.` }
              );
            } catch (err) {
              setNotice({ type: "error", text: err.message });
            }
          }}
        />
      )}

            {showInvite && (
        <InviteModal
          groupName={workspace.group.name}
          onResend={(invitationId) => ws.resendInvitation(invitationId)}
          onSend={async (emails) => {
            const results = await ws.invite(emails);
            const saved = results.filter((r) => r.result === "invited");
            const accepted = saved.filter((r) => r.emailSent).length;
            if (saved.length > 0) {
              const firstError = saved.find((r) => !r.emailSent)?.emailError;
              setNotice(
                accepted === saved.length
                  ? { type: "success", text: `${accepted} invitation email${accepted === 1 ? "" : "s"} accepted by the email provider. They're pending until accepted.` }
                  : { type: "error", text: `${saved.length} invitation${saved.length === 1 ? "" : "s"} saved, but ${saved.length - accepted} email${saved.length - accepted === 1 ? "" : "s"} could not be sent: ${firstError}` }
              );
            }
            return results;
          }}
          onClose={() => setShowInvite(false)}
        />
      )}
    </div>
  );
}

// CHANGED: lets the owner attach one of their analysed documents later
function AttachDocument({ documents, onAttach }) {
  const options = documents.filter((d) => d.status === "analysed");
  const [documentId, setDocumentId] = useState("");
  const [busy, setBusy] = useState(false);

  if (options.length === 0) {
    return (
      <p className="muted">
        Analyse a document in <Link to="/documents">My Documents</Link>, then attach it here to share its requirements with the group.
      </p>
    );
  }

  return (
    <div className="cb-attach">
      <select value={documentId} onChange={(e) => setDocumentId(e.target.value)} disabled={busy} aria-label="Analysed document to attach">
        <option value="">Choose an analysed document…</option>
        {options.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select>
      <button
        className="btn primary"
        disabled={!documentId || busy}
        onClick={async () => {
          setBusy(true);
          await onAttach(documentId);
          setBusy(false);
        }}
      >
        {busy ? "Attaching…" : "Attach document"}
      </button>
    </div>
  );
}