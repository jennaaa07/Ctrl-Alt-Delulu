import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import "../StudyPlanner.css";

export default function StudyPlanner({ tasks = [] }) {
  const [studyHours, setStudyHours] = useState(3);
  const [studyPreference, setStudyPreference] = useState("Morning");

  const [loading, setLoading] = useState(false);
  const [studyPlan, setStudyPlan] = useState([]);
  const [error, setError] = useState("");
  const [generated, setGenerated] = useState(false);
  const [completedSessions, setCompletedSessions] = useState([]);

  const pendingTasks = tasks.filter(
    (task) => !task.completed
  );

  const sortedSessions = [...studyPlan].sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);

    if (dateCompare !== 0) return dateCompare;

    return a.startTime.localeCompare(b.startTime);
  });

  const completedCount = completedSessions.length;
  const remainingCount = studyPlan.length - completedCount;

  const getSessionKey = (session, index) =>
    `${session.taskId}-${session.date}-${session.startTime}-${index}`;

  const toggleSession = (key) => {
    setCompletedSessions((previous) =>
      previous.includes(key)
        ? previous.filter((item) => item !== key)
        : [...previous, key]
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString + "T00:00:00");

    return date.toLocaleDateString("en-MY", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const handleGeneratePlan = async () => {
    if (pendingTasks.length === 0 || loading) return;

    setLoading(true);
    setError("");
    setStudyPlan([]);
    setCompletedSessions([]);
    setGenerated(false);

    try {
      const taskIds = pendingTasks.map((task) => task.id);

      const { data, error: functionError } =
        await supabase.functions.invoke(
          "generate-study-plan",
          {
            body: {
              taskIds,
              studyHours,
              studyPreference,
            },
          }
        );

      if (functionError) {
        console.error(functionError);

        throw new Error(
          functionError.message ||
          "Unable to connect to AI study planner."
        );
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (
        !Array.isArray(data?.sessions) ||
        data.sessions.length === 0
      ) {
        throw new Error(
          "AI did not return a valid study schedule."
        );
      }

      setStudyPlan(data.sessions);
      setGenerated(true);

    } catch (err) {
      console.error("Study plan error:", err);

      setError(
        err.message ||
        "Something went wrong. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="study-planner">

      {/* Header */}
      <div className="study-planner-header">
        <div>
          <span className="study-planner-tag">
            ✦ SMART LEARNING
          </span>

          <h1>AI Smart Study Planner</h1>

          <p>
            Your personal AI-powered academic study planner.
            Stay organised and achieve your study goals.
          </p>
        </div>
      </div>

      {/* Statistics */}
      <div className="study-planner-stats">

        <div className="study-stat-card">
          <div className="study-stat-icon purple">📚</div>
          <h3>Pending Tasks</h3>
          <p className="stat-value">{pendingTasks.length}</p>
          <p className="stat-description">
            Tasks waiting to be completed
          </p>
        </div>

        <div className="study-stat-card">
          <div className="study-stat-icon blue">⏰</div>
          <h3>Daily Study Hours</h3>
          <p className="stat-value">{studyHours} hrs</p>
          <p className="stat-description">
            Your daily study availability
          </p>
        </div>

        <div className="study-stat-card">
          <div className="study-stat-icon orange">☀️</div>
          <h3>Study Preference</h3>
          <p className="stat-value preference-value">
            {studyPreference}
          </p>
          <p className="stat-description">
            Your preferred study time
          </p>
        </div>

      </div>

      {/* Main Content */}
      <div className="study-planner-content">

        {/* Preferences */}
        <div className="study-planner-card">

          <div className="study-card-heading">
            <div className="study-heading-icon">⚙️</div>

            <div>
              <h2>Study Preferences</h2>
              <p>Customise your learning routine</p>
            </div>
          </div>

          <div className="study-form-group">
            <label htmlFor="study-hours">
              Available study hours per day
            </label>

            <input
              id="study-hours"
              type="number"
              min="1"
              max="12"
              value={studyHours}
              onChange={(e) => {
                const value = Number(e.target.value);

                if (value >= 1 && value <= 12) {
                  setStudyHours(value);
                }
              }}
            />
          </div>

          <div className="study-form-group">
            <label htmlFor="study-time">
              Preferred study time
            </label>

            <select
              id="study-time"
              value={studyPreference}
              onChange={(e) =>
                setStudyPreference(e.target.value)
              }
            >
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Evening</option>
              <option>Flexible</option>
            </select>
          </div>

          <button
            className="study-primary-button"
            onClick={() =>
              alert("Study preferences saved for this session!")
            }
          >
            Save Preferences
          </button>

          <p className="study-save-note">
            Your preferences currently apply to this session only.
          </p>

        </div>

        {/* AI Generator */}
        <div className="study-planner-card">

          <div className="study-card-heading">
            <div className="study-heading-icon ai-icon">
              ✨
            </div>

            <div>
              <h2>Generate AI Study Plan</h2>
              <p>Let AI organise your academic workload</p>
            </div>
          </div>

          <div className="study-ai-banner">
            <div className="study-ai-banner-icon">🧠</div>

            <div>
              <h3>Study smarter, not harder.</h3>

              <p>
                AI will organise your existing academic tasks
                based on deadlines, priorities and your available
                study time.
              </p>
            </div>
          </div>

          <div className="study-task-summary">
            <div>
              <span>Tasks to organise</span>
              <strong>{pendingTasks.length} Tasks</strong>
            </div>

            <div>
              <span>Daily availability</span>
              <strong>{studyHours} Hours</strong>
            </div>

            <div>
              <span>Preferred time</span>
              <strong>{studyPreference}</strong>
            </div>
          </div>

          <button
            disabled={pendingTasks.length === 0 || loading}
            className="study-primary-button study-generate-button"
            onClick={handleGeneratePlan}
          >
            {loading
              ? "⏳ Generating Your Study Plan..."
              : "✨ Generate Study Plan"}
          </button>

          {loading && (
            <p className="study-save-note">
              AI is preparing your personalised schedule...
            </p>
          )}

          {error && (
            <p
              className="study-empty-note"
              role="alert"
              style={{ color: "#dc2626" }}
            >
              ⚠️ {error}
            </p>
          )}

          {pendingTasks.length === 0 && (
            <p className="study-empty-note">
              No pending tasks available. Add some tasks first!
            </p>
          )}

          {generated && (
            <p className="study-save-note">
              ✅ Your study plan has been generated!
            </p>
          )}

        </div>
      </div>

      {/* Study Schedule Table */}
      <div className="study-planner-card study-schedule-card">

        <div className="study-card-heading">
          <div className="study-heading-icon">📅</div>

          <div>
            <h2>Your Study Schedule</h2>
            <p>Track your daily learning progress</p>
          </div>
        </div>

        {studyPlan.length === 0 ? (

          <div className="study-schedule-placeholder">
            <div className="schedule-icon">🗓️</div>

            <h3>Your study journey starts here!</h3>

            <p>
              Generate your AI study plan to see your tasks
              organised into a personalised checklist.
            </p>
          </div>

        ) : (

          <>
            {/* Progress */}
            <div
              style={{
                display: "flex",
                gap: "16px",
                flexWrap: "wrap",
                margin: "20px 0",
              }}
            >
              <div className="study-task-summary" style={{ flex: 1 }}>
                <div>
                  <span>Completed</span>
                  <strong style={{ color: "#16a34a" }}>
                    {completedCount}
                  </strong>
                </div>
              </div>

              <div className="study-task-summary" style={{ flex: 1 }}>
                <div>
                  <span>Remaining</span>
                  <strong>{remainingCount}</strong>
                </div>
              </div>

              <div className="study-task-summary" style={{ flex: 1 }}>
                <div>
                  <span>Total Sessions</span>
                  <strong>{studyPlan.length}</strong>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div
              style={{
                height: "9px",
                background: "#e5e7eb",
                borderRadius: "20px",
                overflow: "hidden",
                marginBottom: "24px",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${
                    studyPlan.length
                      ? (completedCount / studyPlan.length) * 100
                      : 0
                  }%`,
                  background: "#16a34a",
                  transition: "width 0.3s ease",
                }}
              />
            </div>

            {/* Table */}
            <div style={{ overflowX: "auto" }}>

              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  minWidth: "520px",
                }}
              >
                <thead>
                  <tr style={{ background: "#f3f4f6" }}>
                    <th
                      style={{
                        textAlign: "left",
                        padding: "15px",
                        width: "30%",
                        borderBottom: "1px solid #e5e7eb",
                      }}
                    >
                      📅 Date & Time
                    </th>

                    <th
                      style={{
                        textAlign: "left",
                        padding: "15px",
                        borderBottom: "1px solid #e5e7eb",
                      }}
                    >
                      📚 What To Do
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {sortedSessions.map((session, index) => {
                    const key = getSessionKey(session, index);
                    const isCompleted =
                      completedSessions.includes(key);

                    return (
                      <tr
                        key={key}
                        style={{
                          background: isCompleted
                            ? "#f0fdf4"
                            : "white",
                          opacity: isCompleted ? 0.75 : 1,
                        }}
                      >
                        {/* Left: Date and Time */}
                        <td
                          style={{
                            padding: "16px 15px",
                            verticalAlign: "top",
                            borderBottom: "1px solid #e5e7eb",
                          }}
                        >
                          <strong>
                            {formatDate(session.date)}
                          </strong>

                          <p
                            style={{
                              margin: "8px 0 0",
                              color: "#4b5563",
                              fontWeight: 600,
                            }}
                          >
                            {session.startTime} – {session.endTime}
                          </p>
                        </td>

                        {/* Right: Task and Duration */}
                        <td
                          style={{
                            padding: "16px 15px",
                            verticalAlign: "top",
                            borderBottom: "1px solid #e5e7eb",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              gap: "12px",
                              flexWrap: "wrap",
                            }}
                          >
                            <div style={{ flex: 1 }}>
                              <strong
                                style={{
                                  textDecoration: isCompleted
                                    ? "line-through"
                                    : "none",
                                  color: isCompleted
                                    ? "#6b7280"
                                    : "#1f2937",
                                }}
                              >
                                {session.title}
                              </strong>

                              <p
                                style={{
                                  margin: "8px 0",
                                  color: "#64748b",
                                  fontSize: "14px",
                                }}
                              >
                                ⏱️ {session.durationMinutes} minutes
                              </p>

                              {session.reason && (
                                <p
                                  style={{
                                    margin: "5px 0",
                                    color: "#64748b",
                                    fontSize: "13px",
                                  }}
                                >
                                  💡 {session.reason}
                                </p>
                              )}
                            </div>

                            <label
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "7px",
                                cursor: "pointer",
                                whiteSpace: "nowrap",
                                fontSize: "14px",
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={isCompleted}
                                onChange={() => toggleSession(key)}
                                style={{
                                  width: "18px",
                                  height: "18px",
                                  cursor: "pointer",
                                  accentColor: "#16a34a",
                                }}
                              />

                              {isCompleted ? "Completed" : "Done"}
                            </label>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

            </div>
          </>
        )}

      </div>

    </div>
  );
}
