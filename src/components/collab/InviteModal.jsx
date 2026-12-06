import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_INVITES_AT_ONCE, parseGmailList } from "../../utils/gmail";
import "../../tasks.css";

const RESULT_TEXT = {
  already_member: "Already in this workspace",
  already_invited: "Already has a pending invitation",
  group_full: "The workspace is full (20 people including pending invitations)",
  invalid: "Not a valid Gmail address",
};

export default function InviteModal({ groupName, onSend, onClose }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);
  const inputRef = useRef(null);

  const { valid, invalid } = useMemo(() => parseGmailList(text), [text]);
  const tooMany = valid.length > MAX_INVITES_AT_ONCE;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !sending && onClose();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, sending]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (sending || valid.length === 0 || invalid.length > 0 || tooMany) return;
    setSending(true);
    setError("");
    try {
      setResults(await onSend(valid));
    } catch (err) {
      setError(err.message || "Could not send the invitations.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="tp-overlay" onClick={() => !sending && onClose()}>
      <form className="tp-modal" onSubmit={handleSubmit} noValidate role="dialog" aria-modal="true" aria-label="Invite groupmates" onClick={(e) => e.stopPropagation()}>
        <div className="tp-head">
          <h2>Invite groupmates</h2>
          <p className="muted">{groupName}</p>
        </div>

        <div className="tp-body">
          {error && <div className="banner error" role="alert" style={{ marginTop: 0 }}><span>{error}</span></div>}

          {!results ? (
            <>
              <label>
                Gmail addresses
                <textarea
                  ref={inputRef}
                  className="te-textarea"
                  rows={4}
                  value={text}
                  disabled={sending}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="friend1@gmail.com, friend2@gmail.com"
                />
              </label>
              <p className="muted small">
                Separate addresses with commas, spaces or new lines. Up to {MAX_INVITES_AT_ONCE} at a time.
                Each person must sign in with that Gmail address to join.
              </p>

              {valid.length > 0 && (
                <div className="cb-chips">
                  {valid.map((v) => <span key={v} className="cb-chip ok">✓ {v}</span>)}
                </div>
              )}
              {invalid.length > 0 && (
                <div className="cb-chips">
                  {invalid.map((v) => <span key={v} className="cb-chip bad">✕ {v}</span>)}
                  <span className="field-error">Only Gmail addresses (@gmail.com) can be invited. Remove or fix these.</span>
                </div>
              )}
              {tooMany && <span className="field-error">Please invite at most {MAX_INVITES_AT_ONCE} people at once.</span>}
            </>
          ) : (
            <div className="cb-results">
              {results.map((r) => (
                <div key={r.email} className="cb-result">
                  <strong>{r.email}</strong>
                  {r.result === "invited" ? (
                    r.emailSent ? (
                      <span className="cb-ok">✓ Invitation emailed</span>
                    ) : (
                      <span className="cb-warn">
                        ⚠ Invitation saved, but the email wasn't sent. {r.emailError} You can copy the invite link from the Members tab.
                      </span>
                    )
                  ) : (
                    <span className="cb-warn">{RESULT_TEXT[r.result] || r.result}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="tp-foot">
          <span />
          <div className="tp-foot-actions">
            {!results ? (
              <>
                <button type="button" className="btn secondary" onClick={onClose} disabled={sending}>Cancel</button>
                <button type="submit" className="btn primary" disabled={sending || valid.length === 0 || invalid.length > 0 || tooMany}>
                  {sending ? "Sending…" : `Send Invitation${valid.length > 1 ? "s" : ""}`}
                </button>
              </>
            ) : (
              <button type="button" className="btn primary" onClick={onClose}>Done</button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}