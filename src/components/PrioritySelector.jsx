import "../tasks.css";

const OPTIONS = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

// value: the priority shown ("high" | "medium" | "low")
// pendingValue: the priority being saved right now, or undefined
// isManual: true if the user chose it, false if it was set from the deadline
export default function PrioritySelector({ value, pendingValue, isManual, onChange, taskTitle }) {
  const saving = Boolean(pendingValue);
  const shown = pendingValue || value;

  return (
    <div className="prio-select">
      <div className="prio-group" role="group" aria-label={`Priority for "${taskTitle}"`}>
        {OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`prio-btn ${option.value} ${shown === option.value ? "active" : ""}`}
            aria-pressed={shown === option.value}
            disabled={saving}
            onClick={() => option.value !== value && onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      {saving ? (
        <span className="prio-saving" role="status">Saving…</span>
      ) : (
        // CHANGED
        <span
          className="prio-source"
          title={isManual ? "You chose this priority" : "Set automatically from the deadline"}
        >
          {isManual ? "Set by you" : "Automatic"}
        </span>
      )}
    </div>
  );
}