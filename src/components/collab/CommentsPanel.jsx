import { useState } from "react";
import Avatar from "./Avatar";

const KINDS = [["comment", "Comments"], ["note", "Notes"]];

export default function CommentsPanel({ comments, memberById, isOwner, myUserId, onAdd, onDelete }) {
  const [kind, setKind] = useState("comment");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const shown = comments.filter((c) => c.kind === kind);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    const ok = await onAdd(kind, text); // true when it worked
    if (ok) setText("");
    setBusy(false);
  }

  return (
    <section className="card">
      <div className="tabs" style={{ margin: "0 0 14px" }}>
        {KINDS.map(([value, label]) => (
          <button key={value} className={`tab ${kind === value ? "active" : ""}`} onClick={() => setKind(value)}>
            {label} ({comments.filter((c) => c.kind === value).length})
          </button>
        ))}
      </div>

      <form className="cb-compose" onSubmit={handleSubmit}>
        <textarea
          className="te-textarea"
          rows={3}
          value={text}
          maxLength={2000}
          placeholder={kind === "comment" ? "Write a comment for your group…" : "Add a shared note (e.g. meeting notes, links)…"}
          onChange={(e) => setText(e.target.value)}
          aria-label={kind === "comment" ? "New comment" : "New note"}
        />
        <button className="btn primary" type="submit" disabled={busy || !text.trim()}>
          {busy ? "Posting…" : kind === "comment" ? "Post comment" : "Add note"}
        </button>
      </form>

      {shown.length === 0 ? (
        <p className="muted">{kind === "comment" ? "No comments yet." : "No notes yet."}</p>
      ) : (
        shown.map((c) => {
          const author = memberById.get(c.userId);
          return (
            <div key={c.id} className="cb-comment">
              <Avatar name={author?.name} email={author?.email} url={author?.avatarUrl} size={34} />
              <div className="cb-comment-main">
                <div>
                  <strong>{author?.name || author?.email || "Former member"}</strong>{" "}
                  <span className="muted small">{new Date(c.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                </div>
                <div className="cb-comment-body">{c.body}</div>
              </div>
              {(isOwner || c.userId === myUserId) && (
                <button className="icon-btn" aria-label="Delete this message" onClick={() => onDelete(c)}>🗑️</button>
              )}
            </div>
          );
        })
      )}
    </section>
  );
}