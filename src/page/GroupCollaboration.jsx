import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import useGroupDirectory from "../hooks/useGroupDirectory";
import { useAuth } from "../context/AuthContext";
import * as groupService from "../services/groupService";
import PageHeader from "../components/PageHeader";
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

  // Analysed documents that don't have a workspace yet (optional to attach)
  const attachable = useMemo(() => {
    const used = new Set(directory.groups.map((g) => g.documentId).filter(Boolean));
    return documents.filter((d) => d.status === "analysed" && !used.has(d.id));
  }, [documents, directory.groups]);

  // CHANGED: runs when the form is submitted. Throws if saving fails, so the form shows the message.
  async function handleCreate(fields) {
    const groupId = await groupService.createGroup(fields); // saved in the database
    setShowCreate(false);
    // The workspace page shows the success message and opens on the Members tab
    navigate(`/collaboration/${groupId}`, { state: { created: true } });
  }

  async function respond(action, successText) {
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
      <PageHeader
        title="Smart Task Breakdown"
        subtitle="Work on the same assignment with your groupmates in one shared workspace."
        actions={
          <button
            className="btn primary"
            onClick={() => setShowCreate(true)}
          >
            + Create Workspace
          </button>
        }
      />

      {notice && <div className={`cb-notice ${notice.type}`} role="status" aria-live="polite">{notice.text}</div>}
      {directory.error && <div className="banner error"><span>{directory.error}</span></div>}

      {/* The link from the email */}
      {inviteToken && (
        <InviteLinkCard
          token={inviteToken}
          onAccepted={(groupId) => {
            setParams({});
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
                <button className="btn primary small" onClick={() => respond(() => groupService.acceptInvitation({ id: inv.id }), "You joined the workspace.")}>Accept</button>
                <button className="btn secondary small" onClick={() => respond(() => groupService.declineInvitation(inv.id).then(() => null), "Invitation declined.")}>Decline</button>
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
              message="Create a workspace for your group assignment, then invite your groupmates with their Gmail addresses. Or accept an invitation from a groupmate."
            >
              {/* CHANGED: always a real create button */}
              <button className="btn primary" onClick={() => setShowCreate(true)}>+ Create Workspace</button>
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
          documents={attachable}
          onCreate={handleCreate}
          onClose={() => setShowCreate(false)}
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

/* ---- CHANGED: the Create Workspace form ---- */
const makeRequestId = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
      });

function CreateWorkspaceModal({ documents, onCreate, onClose }) {
  const [form, setForm] = useState({ name: "", assignmentName: "", description: "", documentId: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const savingRef = useRef(false); // instant latch: a second click can't start a second save
  const requestIdRef = useRef(makeRequestId()); // one id per form. The database makes repeats harmless
  const nameRef = useRef(null);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, saving]);

  function chooseDocument(e) {
    const id = e.target.value;
    const doc = documents.find((d) => d.id === id);
    // Suggest the document's name, but never overwrite what the user already typed
    setForm((f) => ({ ...f, documentId: id, assignmentName: f.assignmentName || doc?.name || "" }));
  }

  function validate() {
    const found = {};
    if (!form.name.trim()) found.name = "Please enter a workspace name.";
    else if (form.name.trim().length > 120) found.name = "The workspace name must be 120 characters or fewer.";
    if (!form.assignmentName.trim()) found.assignmentName = "Please enter the assignment name.";
    else if (form.assignmentName.trim().length > 200) found.assignmentName = "The assignment name must be 200 characters or fewer.";
    if (form.description.trim().length > 2000) found.description = "The description must be 2000 characters or fewer.";
    return found;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (savingRef.current) return; // already saving
    setError("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    savingRef.current = true;
    setSaving(true);
    try {
      await onCreate({
        name: form.name.trim(),
        assignmentName: form.assignmentName.trim(),
        description: form.description.trim(),
        documentId: form.documentId,
        requestId: requestIdRef.current,
      });
      // On success the page navigates to the new workspace and this form disappears
    } catch (err) {
      console.error("Create workspace failed:", err); // visible in the browser console for debugging
      setError(err.message || "Could not create the workspace. Please try again.");
      setSaving(false);
      savingRef.current = false;
    }
  }

  return (
    <div className="tp-overlay" onClick={() => !saving && onClose()}>
      <form
        className="tp-modal"
        onSubmit={handleSubmit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-label="Create workspace"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tp-head">
          <h2>Create Workspace</h2>
          <p className="muted">A shared space for your group assignment. You'll be the owner.</p>
        </div>

        <div className="tp-body">
          {error && <div className="banner error" role="alert" style={{ marginTop: 0 }}><span>{error}</span></div>}

          <label>
            Workspace name *
            <input ref={nameRef} type="text" value={form.name} maxLength={120} disabled={saving} onChange={set("name")}
              placeholder="e.g. Software Engineering Group 4" aria-invalid={Boolean(errors.name)} />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </label>

          <label>
            Assignment name *
            <input type="text" value={form.assignmentName} maxLength={200} disabled={saving} onChange={set("assignmentName")}
              placeholder="e.g. Assignment 2: System Design Report" aria-invalid={Boolean(errors.assignmentName)} />
            {errors.assignmentName && <span className="field-error">{errors.assignmentName}</span>}
          </label>

          <label>
            Assignment description (optional)
            <textarea className="te-textarea" rows={3} value={form.description} maxLength={2000} disabled={saving}
              onChange={set("description")} placeholder="What is this assignment about?" />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </label>

          <label>
            Share an analysed document (optional)
            <select value={form.documentId} disabled={saving || documents.length === 0} onChange={chooseDocument}>
              <option value="">{documents.length === 0 ? "No analysed documents available" : "Don't attach one yet"}</option>
              {documents.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <p className="muted small" style={{ marginTop: -6 }}>
            Members see its analysed requirements, never the PDF file. You can attach one later too.
          </p>
        </div>

        <div className="tp-foot">
          <span />
          <div className="tp-foot-actions">
            <button type="button" className="btn secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Creating…" : "Create Workspace"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}