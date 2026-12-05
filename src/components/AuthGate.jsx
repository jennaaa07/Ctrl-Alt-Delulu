import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { isSupabaseConfigured } from "../lib/supabaseClient";

export default function AuthGate({ children }) {
  const { user, loading, signIn, signUp } = useAuth();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  if (!isSupabaseConfigured) {
    return (
      <div className="auth-wrap">
        <div className="card auth-card">
          <h1>Supabase is not configured</h1>
          <p className="muted">
            Create a file named <code>.env.local</code> in the project root with{" "}
            <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, then restart{" "}
            <code>npm run dev</code>.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="auth-wrap"><p className="muted">Loading…</p></div>;
  }

  if (user) return children; // logged in: show the app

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
        <div className="brand" style={{ color: "var(--text)", marginBottom: 0 }}>🎓 TaskLulu</div>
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