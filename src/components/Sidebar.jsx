
import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard", icon: "📊" },
  { to: "/hub", label: "Document Hub", icon: "🗂️" },
  { to: "/calendar", label: "Deadline Calendar", icon: "🗓️" },
  { to: "/documents", label: "My Documents", icon: "📄" },
  { to: "/tasks", label: "My Tasks", icon: "✅" },
  { to: "/collaboration", label: "Smart Task Breakdown", icon: "👥" },
  { to: "/study-planner", label: "AI Study Planner", icon: "🧠" },
  { to: "/rubric-checker", label: "AI Rubric Checker", icon: "🎯" },
];

export default function Sidebar({
  isOpen,
  onClose,
  userEmail,
  onSignOut,
  badges = {},
}) {
  return (
    <>
      {isOpen && (
        <div
          className="overlay"
          onClick={onClose}
        />
      )}

      <aside className={`sidebar ${isOpen ? "open" : ""}`}>

        <div className="brand-card">
          <div className="brand">
            🎓 TaskLulu <span>AI</span>
          </div>

          <div className="brand-subtitle">
            Your Academic <br />
            Success Companion
          </div>
        </div>

        <nav>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              onClick={onClose}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <span>{link.icon}</span>
              {link.label}

              {badges[link.to] > 0 && (
                <span
                  className="nav-badge"
                  aria-label={`${badges[link.to]} pending invitations`}
                >
                  {badges[link.to]}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <div
            className="sidebar-email"
            title={userEmail}
          >
            {userEmail}
          </div>

          <button
            className="signout-btn"
            onClick={onSignOut}
          >
            Sign out
          </button>
        </div>

      </aside>
    </>
  );
}
