import { useState } from "react";

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#0ea5e9", "#ef4444"];

// A profile picture, or coloured initials when there is none
export default function Avatar({ name, email, url, size = 36 }) {
  const [failed, setFailed] = useState(false);
  const label = (name || email || "?").trim();
  const initials =
    label.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join("") || "?";
  const color = COLORS[[...label].reduce((sum, c) => sum + c.charCodeAt(0), 0) % COLORS.length];
  const style = { width: size, height: size, fontSize: size * 0.38 };

  if (url && !failed) {
    return <img className="cb-avatar" src={url} alt="" style={style} referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
  }
  return <span className="cb-avatar" style={{ ...style, background: color }} aria-hidden="true">{initials}</span>;
}