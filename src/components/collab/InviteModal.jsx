
import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_INVITES_AT_ONCE, parseGmailList } from "../../utils/gmail";
import "../../tasks.css";

const RESULT_TEXT = {
  already_member: "Already in this workspace.",
  group_full: "The workspace is full (20 people including pending invitations).",
  invalid: "Not a valid Gmail address.",
};

export default function InviteModal({
  groupName,
  onClose,
  onSend,
  onResend,
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);
  const [resending, setResending] = useState(null);
  const inputRef = useRef(null);

  const { valid, invalid } = useMemo(
    () => parseGmailList(text),
    [text]
  );

  const tooMany = valid.length > MAX_INVITES_AT_ONCE;
  const busy = sending || resending !== null;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape" && !busy) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKey);

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, busy]);

  async function handleSubmit(e) {
    e.preventDefault();

    if (busy || valid.length === 0 || invalid.length > 0 || tooMany) {
      return;
    }

    setSending(true);
    setError("");

    try {
      const response = await onSend(valid);
      setResults(response);
    } catch (err) {
      setError(err.message || "Could not send the invitations.");
    } finally {
      setSending(false);
    }
  }

  async function resend(row) {
    if (!onResend) return;

    setResending(row.email);

    try {
      const outcome = await onResend(row.invitationId);

      setResults((prev) =>
        prev.map((r) =>
          r.email === row.email
            ? {
                ...r,
                result: "invited",
                emailSent: outcome.sent === true,
                emailError: outcome.sent
                  ? ""
                  : outcome.error || "The email was not sent.",
              }
            : r
        )
      );
    } catch (err) {
      setResults((prev) =>
        prev.map((r) =>
          r.email === row.email
            ? {
                ...r,
                result: "invited",
                emailSent: false,
                emailError: err.message,
              }
            : r
        )
      );
    } finally {
      setResending(null);
    }
  }

  return (
    <div
      className="tp-overlay"
      onClick={() => !busy && onClose()}
    >
      <form
        className="tp-modal"
        onSubmit={handleSubmit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-label="Invite groupmates"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tp-head">
          <h2>Invite groupmates</h2>
          <p className="muted">{groupName}</p>
        </div>

        <div className="tp-body">
          {error && (
            <div
              className="banner error"
              role="alert"
              style={{ marginTop: 0 }}
            >
              <span>{error}</span>
            </div>
          )}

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
                Separate addresses with commas, spaces or new lines.
                Up to {MAX_INVITES_AT_ONCE} at a time.
                Each person must sign in with that Gmail address to join.
              </p>

              {valid.length > 0 && (
                <div className="cb-chips">
                  {valid.map((v) => (
                    <span key={v} className="cb-chip ok">
                      ✓ {v}
                    </span>
                  ))}
                </div>
              )}

              {invalid.length > 0 && (
                <div className="cb-chips">
                  {invalid.map((v) => (
                    <span key={v} className="cb-chip bad">
                      ✕ {v}
                    </span>
                  ))}

                  <span className="field-error">
                    Only Gmail addresses (@gmail.com) can be invited.
                    Remove or fix these.
                  </span>
                </div>
              )}

              {tooMany && (
                <span className="field-error">
                  Please invite at most {MAX_INVITES_AT_ONCE} people at once.
                </span>
              )}

              {sending && (
                <p className="muted small" role="status">
                  Saving the invitations and sending the emails…
                </p>
              )}
            </>
          ) : (
            <div className="cb-results">
              {results.map((r) => (
                <div key={r.email} className="cb-result">
                  <strong>{r.email}</strong>

                  {r.result === "invited" && r.emailSent && (
                    <span className="cb-ok">
                      ✓ Invitation saved. The email was accepted by the
                      email provider. Ask them to check their inbox
                      (and spam folder).
                    </span>
                  )}

                  {r.result === "invited" && !r.emailSent && (
                    <>
                      <span className="cb-warn">
                        ⚠ Invitation saved, but the email was NOT sent.
                        {" "}{r.emailError}
                      </span>

                      <span className="muted small">
                        You can retry, or copy the invite link from the Members tab.
                      </span>
                    </>
                  )}

                  {r.result === "already_invited" && (
                    <span className="cb-warn">
                      Already has a pending invitation (no duplicate was created).
                      {" "}
                      {r.emailSentAt
                        ? "An email was sent before."
                        : "No email has been sent yet."}
                    </span>
                  )}

                  {RESULT_TEXT[r.result] && (
                    <span className="cb-warn">
                      {RESULT_TEXT[r.result]}
                    </span>
                  )}

                  {r.invitationId &&
                    !(r.result === "invited" && r.emailSent) && (
                      <button
                        type="button"
                        className="btn secondary small"
                        style={{ justifySelf: "start" }}
                        disabled={busy}
                        onClick={() => resend(r)}
                      >
                        {resending === r.email
                          ? "Sending…"
                          : "Resend email"}
                      </button>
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
                <button
                  type="button"
                  className="btn secondary"
                  onClick={onClose}
                  disabled={sending}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn primary"
                  disabled={
                    sending ||
                    valid.length === 0 ||
                    invalid.length > 0 ||
                    tooMany
                  }
                >
                  {sending
                    ? "Sending…"
                    : `Send Invitation${valid.length > 1 ? "s" : ""}`}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn primary"
                disabled={busy}
                onClick={onClose}
              >
                Done
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
