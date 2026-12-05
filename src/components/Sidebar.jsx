import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard", icon: "📊" },
  { to: "/upload", label: "Upload Document", icon: "📤" },
  { to: "/documents", label: "My Documents", icon: "📄" },
  { to: "/tasks", label: "My Tasks", icon: "✅" },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && <div className="overlay" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="brand">🎓 TaskLulu <span>AI</span></div>
        <nav>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              onClick={onClose}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <span>{link.icon}</span> {link.label}
            </NavLink>
          ))}
        </nav>
        <p className="sidebar-note">MVP preview · sample data</p>
      </aside>
    </>
  );
}