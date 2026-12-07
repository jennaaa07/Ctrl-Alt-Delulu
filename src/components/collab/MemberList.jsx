import { useState } from "react";
import Avatar from "./Avatar";
import { formatShortDate } from "../../utils/calendar";

export default function MemberList({
  members, 
  invitations, 
  isOwner, 
  myUserId,
  onInvite, 
  onRemove, 
  onRevoke, 
  onCopyLink, 
  onResend,
  onCheckEmail,
  onLeave, 
  onDeleteGroup,
}) {
  const [confirm, setConfirm] = useState(null); 
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setBusy(true);
    await action(); 
    setBusy(false);
    setConfirm(null);
  }

  return (
    <div className="cb-members">
      <section className="card">
        <div className="section-head">
          <h2>Members ({members.length})</h2>
          {isOwner && <button className="btn primary small" onClick={onInvite}>+ Invite groupmates</button>}
        </div>

        {members.map((m) => (
          <div key={m.userId} className="cb-member">
            <Avatar name={m.name} email={m.email} url={m.avatarUrl} size={40} />
            <div className="cb-member-info">
              <div className="task-title">
                {m.name || m.email} {m.userId === myUserId && <span className="muted">(you)</span>}
              </div>
              <div className="muted small">{m.email}</div>
            </div>
            <div className="cb-member-tags">
              <span className={`cb-badge ${m.role === "owner" ? "owner" : "member"}`}>{m.role === "owner" ? "Owner" : "Member"}</span>
              <span className="cb-badge accepted">Accepted</span>
            </div>
            {isOwner && m.userId !== myUserId && (
              confirm === `remove:${m.userId}` ? (
                <span className="cb-confirm">
                  <button className="btn danger small" disabled={busy} onClick={() => run(() => onRemove(m))}>Remove</button>
                  <button className="btn secondary small" disabled={busy} onClick={() => setConfirm(null)}>Keep</button>
                </span>
              ) : (
                <button className="icon-btn" aria-label={`Remove ${m.name || m.email}`} title="Remove from workspace" onClick={() => setConfirm(`remove:${m.userId}`)}>🗑️</button>
              )
            )}
          </div>
        ))}
      </section>

            {isOwner && (
        <section className="card">
          <div className="section-head">
            <h2>Invitations</h2>
            <button className="btn secondary small" onClick={onCheckEmail}>Check email setup</button>
          </div>
          {invitations.length === 0 ? (
            <p className="muted">No pending invitations. Invite groupmates with their Gmail addresses.</p>
          ) : (
            invitations.map((inv) => {
              // The most recent email attempt decides what we show
              const emailLine = inv.status !== "pending"
                ? ""
                : inv.emailError
                  ? "Last email attempt failed"
                  : inv.emailSentAt
                    ? "Email accepted by the email provider"
                    : "Email not sent yet";
              return (
                <div key={inv.id} className="cb-member">
                  <Avatar email={inv.email} size={40} />
                  <div className="cb-member-info">
                    <div className="task-title">{inv.email}</div>
                    <div className="muted small">
                      Invited {formatShortDate(inv.createdAt.slice(0, 10))}
                      {emailLine && ` · ${emailLine}`}
                    </div>
                    {inv.emailError && inv.status === "pending" && <div className="field-error">{inv.emailError}</div>}
                  </div>
                  <span className={`cb-badge ${inv.status}`}>
                    {inv.status === "pending" ? "Pending" : inv.status === "expired" ? "Expired" : "Declined"}
                  </span>
                  {inv.status === "pending" && (
                    <span className="cb-confirm">
                      <button className="btn primary small" disabled={busy} onClick={() => run(() => onResend(inv))}>
                        {inv.emailSentAt && !inv.emailError ? "Resend email" : "Send email"}
                      </button>
                      <button className="btn secondary small" onClick={() => onCopyLink(inv)}>Copy link</button>
                      <button className="btn danger small" disabled={busy} onClick={() => run(() => onRevoke(inv))}>Cancel</button>
                    </span>
                  )}
                </div>
              );
            })
          )}
        </section>
      )}

      <section className="card cb-danger">
        {isOwner ? (
          confirm === "delete" ? (
            <>
              <span>Delete this workspace for everyone? Comments and shared tasks will be lost. Your document stays.</span>
              <button className="btn danger small" disabled={busy} onClick={() => run(onDeleteGroup)}>Yes, delete workspace</button>
              <button className="btn secondary small" disabled={busy} onClick={() => setConfirm(null)}>Cancel</button>
            </>
          ) : (
            <button className="btn danger small" onClick={() => setConfirm("delete")}>Delete workspace</button>
          )
        ) : confirm === "leave" ? (
          <>
            <span>Leave this workspace? You'll need a new invitation to come back.</span>
            <button className="btn danger small" disabled={busy} onClick={() => run(onLeave)}>Yes, leave</button>
            <button className="btn secondary small" disabled={busy} onClick={() => setConfirm(null)}>Stay</button>
          </>
        ) : (
          <button className="btn danger small" onClick={() => setConfirm("leave")}>Leave workspace</button>
        )}
      </section>
    </div>
  );
}