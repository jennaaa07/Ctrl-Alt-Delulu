import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import useGroupDirectory from "../hooks/useGroupDirectory";
import { useAuth } from "../context/AuthContext";
import * as groupService from "../services/groupService";
import "../collab.css";
import "../tasks.css";

export default function GroupCollaboration({ documents, onInvitationsChanged }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const inviteToken = params.get("invite"); // the link from the email
  const directory = useGroupDirectory(user?.id);

  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Analysed documents that don't have a workspace yet
  const shareable = useMemo(() => {
    const used = new Set(directory.groups.map((g) => g.documentId));
    return documents.filter((d) => d.status === "analysed" && !used.has(d.id));
  }, [documents, directory.groups]);

  async function respond(action, invitation, successText) {
    try {
      const groupId = await action();
      await directory.reload();
      onInvitationsChanged?.();
      setNotice({ type: "success", text: successText });
      if (groupId) navigate(`/collaboration/${groupId}`);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  }

  return (
    <div className="cb-page">
      <div className="section-head">
        <div>
          <h1>Group Collaboration</h1>
          <p className="muted">Work on the same analysed assignment with your groupmates, without uploading it again.</p>
        </div>
        <button className="btn primary" onClick={() => setShowCreate(true)}>+ New workspace</button>
      </div>

      {notice && <div className={`cb-notice ${notice.type}`} role="status" aria-live="polite">{notice.text}</div>}
      {directory.error && <div className="banner error"><span>{directory.error}</span></div>}

      {/* The link from the email */}
      {inviteToken && (
        <InviteLinkCard
          token={inviteToken}
          onAccepted={(groupId) => {
            setParams({}); // remove ?invite= from the address
            directory.reload();
            onInvitationsChanged?.();
            navigate(`/collaboration/${groupId}`);
          }}
          onDone={() => {
            setParams({});
            directory.reload();
            onInvitationsChanged?.();
          }}
        />
      )}

      {/* Invitations waiting for me */}
      {directory.invitations.length > 0 && (
        <section className="card cb-pending">
          <h2>Invitations for you ({directory.invitations.length})</h2>
          {directory.invitations.map((inv) => (
            <div key={inv.id} className="cb-invite-row">
              <div>
                <strong>{inv.groupName}</strong>
                <div className="muted small">Invited by {inv.inviterName || "a groupmate"}</div>
              </div>
              <div className="cb-confirm">
                <button className="btn primary small" onClick={() => respond(() => groupService.acceptInvitation({ id: inv.id }), inv, "You joined the workspace.")}>Accept</button>
                <button className="btn secondary small" onClick={() => respond(() => groupService.declineInvitation(inv.id).then(() => null), inv, "Invitation declined.")}>Decline</button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section>
        <h2 style={{ marginBottom: 12 }}>Your workspaces</h2>
        {directory.loading ? (
          <p className="muted">Loading…</p>
        ) : directory.groups.length === 0 ? (
          <div className="card">
            <EmptyState
              icon="👥"
              title="No workspaces yet."
              message={
                shareable.length > 0
                  ? "Create a workspace for one of your analysed assignments, then invite your groupmates."
                  : "Analyse an assignment first, then share it here. Or accept an invitation from a groupmate."
              }
            >
              {shareable.length > 0 ? (
                <button className="btn primary" onClick={() => setShowCreate(true)}>+ New workspace</button>
              ) : (
                <Link to="/documents" className="btn primary">Go to My Documents</Link>
              )}
            </EmptyState>
          </div>
        ) : (
          <div className="cb-grid">
            {directory.groups.map((g) => (
              <Link key={g.id} to={`/collaboration/${g.id}`} className="card cb-card">
                <div className="cb-card-top">
                  <span className="doc-icon">👥</span>
                  <span className={`cb-badge ${g.role === "owner" ? "owner" : "member"}`}>{g.role === "owner" ? "Owner" : "Member"}</span>
                </div>
                <div className="task-title">{g.name}</div>
                <div className="muted small cb-ellipsis">📄 {g.assignmentName}</div>
                <div className="muted small">
                  {g.memberCount} member{g.memberCount === 1 ? "" : "s"}
                  {g.pendingInvites > 0 && ` · ${g.pendingInvites} invitation${g.pendingInvites === 1 ? "" : "s"} pending`}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {showCreate && (
        <CreateWorkspaceModal
          documents={shareable}
          onClose={() => setShowCreate(false)}
          onCreate={async (documentId, name) => {
            const groupId = await groupService.createGroup(documentId, name);
            setShowCreate(false);
            navigate(`/collaboration/${groupId}`);
          }}
        />
      )}
    </div>
  );
}

/* ---- The card shown when someone opens the emailed link ---- */
function InviteLinkCard({ token, onAccepted, onDone }) {
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    groupService
      .previewInvitation(token)
      .then((data) => !ignore && setState({ loading: false, data, error: "" }))
      .catch((err) => !ignore && setState({ loading: false, data: null, error: err.message }));
    return () => {
      ignore = true;
    };
  }, [token]);

  async function accept() {
    setBusy(true);
    setError("");
    try {
      onAccepted(await groupService.acceptInvitation({ token }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function decline() {
    setBusy(true);
    setError("");
    try {
      await groupService.declineInvitation(state.data.invitationId);
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const { loading, data } = state;
  let body;
  if (loading) body = <p className="muted">Checking your invitation…</p>;
  else if (state.error) body = <p className="error" style={{ margin: 0 }}>{state.error}</p>;
  else if (!data?.found) body = <p>This invitation link isn't valid.</p>;
  else if (!data.emailMatches) {
    body = <p>This invitation was sent to a different Gmail address. Sign out and sign in with the address it was sent to.</p>;
  } else if (data.status !== "pending") {
    body = <p>This invitation is no longer valid ({data.status}). Ask the group owner to send a new one.</p>;
  } else {
    body = (
      <>
        <p><strong>{data.inviterName || "A groupmate"}</strong> invited you to join <strong>{data.groupName}</strong>.</p>
        <div className="cb-confirm">
          <button className="btn primary" disabled={busy} onClick={accept}>{busy ? "Please wait…" : "Accept invitation"}</button>
          <button className="btn secondary" disabled={busy} onClick={decline}>Decline</button>
        </div>
      </>
    );
  }

  return (
    <section className="card cb-pending">
      <h2>Group invitation</h2>
      {body}
      {error && <p className="error">{error}</p>}
      {!loading && (!data?.found || !data.emailMatches || data.status !== "pending") && (
        <button className="btn secondary small" onClick={onDone} style={{ marginTop: 10 }}>Dismiss</button>
      )}
    </section>
  );
}

/* ---- Pick one of my analysed documents to turn into a workspace ---- */
function CreateWorkspaceModal({ documents, onCreate, onClose }) {
  const [documentId, setDocumentId] = useState(documents[0]?.id || "");
  const [name, setName] = useState(documents[0]?.name || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function choose(id) {
    setDocumentId(id);
    setName(documents.find((d) => d.id === id)?.name || "");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving || !documentId) return;
    setSaving(true);
    setError("");
    try {
      await onCreate(documentId, name.trim());
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="tp-overlay" onClick={() => !saving && onClose()}>
      <form className="tp-modal" onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-label="New workspace" onClick={(e) => e.stopPropagation()}>
        <div className="tp-head"><h2>New workspace</h2></div>
        <div className="tp-body">
          {error && <div className="banner error" role="alert" style={{ marginTop: 0 }}><span>{error}</span></div>}
          {documents.length === 0 ? (
            <p className="muted">
              You have no analysed documents without a workspace. Analyse a document in My Documents first. Each document can have one workspace.
            </p>
          ) : (
            <>
              <label>
                Assignment (analysed document)
                <select value={documentId} disabled={saving} onChange={(e) => choose(e.target.value)}>
                  {documents.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
              <label>
                Workspace name
                <input type="text" value={name} maxLength={120} disabled={saving} onChange={(e) => setName(e.target.value)} />
              </label>
              <p className="muted small">
                Members will see this assignment's analysis, but never the PDF file or your other documents.
              </p>
            </>
          )}
        </div>
        <div className="tp-foot">
          <span />
          <div className="tp-foot-actions">
            <button type="button" className="btn secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="btn primary" disabled={saving || documents.length === 0}>{saving ? "Creating…" : "Create workspace"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}