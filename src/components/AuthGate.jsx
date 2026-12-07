import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { isSupabaseConfigured } from "../lib/supabaseClient";

// Where people land after signing in. The Dashboard route in my version is "/".
// If your Dashboard is at /dashboard, change it here.
const DASHBOARD_PATH = "/";

export default function AuthGate({ children }) {
  const { user, loading, isRecovery, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // CHANGED: remembers that the sign-in screen was shown in this page load.
  // A page refresh with a valid session never shows it, so a refresh keeps you on the same page.
  const sawSignInScreen = useRef(false);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      sawSignInScreen.current = true;
      return;
    }

    // The user has JUST signed in (they came from the sign-in screen)
    if (sawSignInScreen.current && !isRecovery) {
      sawSignInScreen.current = false;
      // Exception: an invitation link keeps its destination so the invitation can be accepted
      const invite = new URLSearchParams(location.search).get("invite");
      navigate(
        invite ? `/collaboration?invite=${encodeURIComponent(invite)}` : DASHBOARD_PATH,
        { replace: true } // replace: the Back button doesn't return to the sign-in screen
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading, isRecovery]);

  if (!isSupabaseConfigured) {
    return (
      <div className="auth-wrap">
        <div className="card auth-card">
          <h1>Supabase is not configured</h1>
          <p className="muted">
            Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your environment
            variables (a <code>.env.local</code> file locally, or the project settings on Vercel), then restart or redeploy.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="auth-wrap"><p className="muted">Loading…</p></div>;
  }

  if (user) return children; // signed in: show the app (every page is protected by this gate)

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const action = mode === "signin" ? signIn : signUp;
    const { data, error: authError } = await action(email, password);
    if (authError) {
      setError(authError.message);
    } else if (mode === "signup" && !data.session) {
      setMessage("Account created. Check your email to confirm your address, then sign in.");
    }
    setBusy(false);
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={handleSubmit}>
        <div className="brand" style={{ color: "var(--text)", marginBottom: 0 }}>🎓 TaskLulu AI</div>
        <h1>{mode === "signin" ? "Sign in" : "Create your account"}</h1>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
        </label>
        {error && <p className="error" style={{ marginTop: 0 }}>{error}</p>}
        {message && <div className="info-box">{message}</div>}
        <button className="btn primary" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Sign up"}
        </button>
        <button
          type="button"
          className="auth-switch"
          onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setMessage(""); }}
        >
          {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}