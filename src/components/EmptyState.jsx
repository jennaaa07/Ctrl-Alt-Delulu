export default function EmptyState({ icon, title, message, children }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <strong>{title}</strong>
      {message && <p>{message}</p>}
      {children}
    </div>
  );
}