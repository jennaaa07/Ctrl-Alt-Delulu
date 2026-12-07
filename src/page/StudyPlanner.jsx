
import { useState } from "react";
import "../StudyPlanner.css";

export default function StudyPlanner({ tasks = [] }) {
  const [studyHours, setStudyHours] = useState(3);
  const [studyPreference, setStudyPreference] = useState("Morning");

  const pendingTasks = tasks.filter((task) => !task.completed);

  return (
    <div className="study-planner">

      {/* Header */}
      <div className="study-planner-header">
        <div>
          <span className="study-planner-tag">✦ SMART LEARNING</span>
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

        {/* Study Preferences */}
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
                setStudyHours(Math.min(12, Math.max(1, value)));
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
              onChange={(e) => setStudyPreference(e.target.value)}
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

        {/* AI Study Plan */}
        <div className="study-planner-card">
          <div className="study-card-heading">
            <div className="study-heading-icon ai-icon">✨</div>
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
            disabled={pendingTasks.length === 0}
            className="study-primary-button study-generate-button"
          >
            ✨ Generate Study Plan
          </button>

          {pendingTasks.length === 0 && (
            <p className="study-empty-note">
              No pending tasks available. Add some tasks first!
            </p>
          )}
        </div>

      </div>

      {/* Schedule */}
      <div className="study-planner-card study-schedule-card">
        <div className="study-card-heading">
          <div className="study-heading-icon">📅</div>
          <div>
            <h2>Your Study Schedule</h2>
            <p>Your personalised study sessions will appear here</p>
          </div>
        </div>

        <div className="study-schedule-placeholder">
          <div className="schedule-icon">🗓️</div>
          <h3>Your study journey starts here!</h3>
          <p>
            Generate your AI study plan to see your tasks
            organised into a personalised daily schedule.
          </p>
        </div>
      </div>

    </div>
  );
}
