import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth/mammoth.browser";
import PageHeader from "../components/PageHeader";
import "../rubric-checker.css";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TEXT_LENGTH = 50000;

async function extractFileText(file) {
  if (!file) throw new Error("Please select a file.");

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("File is too large. Maximum file size is 10 MB.");
  }

  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf")) {
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;

    const pages = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      const pageText = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");

      pages.push(pageText);
    }

    return pages.join("\n\n");
  }

  if (name.endsWith(".docx")) {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    return result.value;
  }

  throw new Error("Unsupported file type. Please upload a PDF or DOCX file.");
}

export default function RubricChecker() {
  const [assignmentText, setAssignmentText] = useState("");
  const [rubricText, setRubricText] = useState("");

  const [assignmentFile, setAssignmentFile] = useState("");
  const [rubricFile, setRubricFile] = useState("");

  const [loadingFile, setLoadingFile] = useState("");
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function handleFile(file, type) {
    if (!file) return;

    setError("");
    setResult(null);
    setLoadingFile(type);

    try {
      const text = await extractFileText(file);
      const cleanedText = text.trim();

      if (!cleanedText) {
        throw new Error(
          "No readable text was found. This may be a scanned PDF. Please use a text-based PDF or paste the text manually."
        );
      }

      if (type === "assignment") {
        setAssignmentText(cleanedText.slice(0, MAX_TEXT_LENGTH));
        setAssignmentFile(file.name);
      } else {
        setRubricText(cleanedText.slice(0, MAX_TEXT_LENGTH));
        setRubricFile(file.name);
      }
    } catch (err) {
      setError(err.message || "Could not read the selected file.");
    } finally {
      setLoadingFile("");
    }
  }

  
async function handleCheck() {
  setError("");
  setResult(null);

  const assignment = assignmentText.trim();
  const rubric = rubricText.trim();

  if (!assignment) {
    setError("Please paste or upload your assignment first.");
    return;
  }

  if (!rubric) {
    setError("Please paste or upload your marking rubric first.");
    return;
  }

  if (
    assignment.length > MAX_TEXT_LENGTH ||
    rubric.length > MAX_TEXT_LENGTH
  ) {
    setError("Each text field must be 50,000 characters or fewer.");
    return;
  }

  setLoading(true);

  try {
    const { data, error: functionError } =
      await supabase.functions.invoke("ai-rubric-checker", {
        body: {
          assignmentText: assignment,
          rubricText: rubric,
        },
      });

    if (functionError) {
      console.error("Supabase Function Error:", functionError);

      let detailedMessage = functionError.message;

      // Read the actual response returned by the Edge Function.
      if (functionError.context) {
        try {
          const response = functionError.context.clone();
          const responseBody = await response.json();

          console.error("Edge Function Response:", responseBody);

          if (responseBody?.error) {
            detailedMessage = responseBody.error;
          } else {
            detailedMessage = JSON.stringify(responseBody);
          }
        } catch (readError) {
          console.error("Could not read error response:", readError);

          try {
            detailedMessage =
              await functionError.context.clone().text();
          } catch {
            // Keep the original error message.
          }
        }

        const status = functionError.context.status;

        throw new Error(
          `Server error (${status}): ${detailedMessage}`
        );
      }

      throw new Error(
        detailedMessage ||
          "Unable to connect to the AI Rubric Checker."
      );
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    if (
      !data?.evaluation ||
      !Array.isArray(data.evaluation.criteria)
    ) {
      throw new Error(
        "AI returned an invalid evaluation. Please try again."
      );
    }

    setResult(data.evaluation);
  } catch (err) {
    console.error("AI Rubric Checker error:", err);
    setError(
      err.message || "Something went wrong. Please try again."
    );
  } finally {
    setLoading(false);
  }
}


  function resetChecker() {
    setAssignmentText("");
    setRubricText("");
    setAssignmentFile("");
    setRubricFile("");
    setResult(null);
    setError("");
  }

  return (
    <div className="rubric-page">
      <PageHeader
        title="AI Rubric Checker"
        subtitle="Evaluate your assignment against your lecturer's marking criteria and discover how to improve before submission."
      />

      <div className="rubric-intro">
        <div className="rubric-intro-icon">🎯</div>
        <div>
          <h2>Know where your assignment stands.</h2>
          <p>
            Submit your assignment and marking rubric. AI will compare your
            work against each criterion and provide an estimated evaluation
            with practical improvement suggestions.
          </p>
        </div>
      </div>

      <div className="rubric-input-grid">
        <section className="rubric-card">
          <div className="rubric-card-heading">
            <span className="rubric-icon">📝</span>
            <div>
              <h2>Assignment Content</h2>
              <p>Paste your assignment or upload a file.</p>
            </div>
          </div>

          <label className="rubric-upload">
            <span>📎 Upload Assignment</span>
            <small>PDF or DOCX · Maximum 10 MB</small>
            <input
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              disabled={Boolean(loadingFile) || loading}
              onChange={(e) => {
                handleFile(e.target.files?.[0], "assignment");
                e.target.value = "";
              }}
            />
          </label>

          {assignmentFile && (
            <p className="rubric-file-name">📄 {assignmentFile}</p>
          )}

          {loadingFile === "assignment" && (
            <p className="rubric-help">Reading assignment file...</p>
          )}

          <label className="rubric-field-label" htmlFor="rubric-assignment">
            Or paste your assignment here
          </label>
          <textarea
            id="rubric-assignment"
            value={assignmentText}
            onChange={(e) => {
              setAssignmentText(e.target.value);
              setResult(null);
            }}
            placeholder="Paste your assignment content here..."
            rows={12}
            disabled={loading}
          />
          <div className="rubric-character-count">
            {assignmentText.length.toLocaleString()} / 50,000 characters
          </div>
        </section>

        <section className="rubric-card">
          <div className="rubric-card-heading">
            <span className="rubric-icon">📊</span>
            <div>
              <h2>Marking Rubric</h2>
              <p>Paste your lecturer's marking criteria or upload it.</p>
            </div>
          </div>

          <label className="rubric-upload">
            <span>📎 Upload Marking Rubric</span>
            <small>PDF or DOCX · Maximum 10 MB</small>
            <input
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              disabled={Boolean(loadingFile) || loading}
              onChange={(e) => {
                handleFile(e.target.files?.[0], "rubric");
                e.target.value = "";
              }}
            />
          </label>

          {rubricFile && (
            <p className="rubric-file-name">📄 {rubricFile}</p>
          )}

          {loadingFile === "rubric" && (
            <p className="rubric-help">Reading rubric file...</p>
          )}

          <label className="rubric-field-label" htmlFor="rubric-criteria">
            Or paste your marking rubric here
          </label>
          <textarea
            id="rubric-criteria"
            value={rubricText}
            onChange={(e) => {
              setRubricText(e.target.value);
              setResult(null);
            }}
            placeholder="Example:
Introduction - 10 marks
Literature Review - 20 marks
Methodology - 25 marks
Discussion - 25 marks
Conclusion - 10 marks
References - 10 marks"
            rows={12}
            disabled={loading}
          />
          <div className="rubric-character-count">
            {rubricText.length.toLocaleString()} / 50,000 characters
          </div>
        </section>
      </div>

      {error && (
        <div className="rubric-error" role="alert">
          ⚠️ {error}
        </div>
      )}

      <div className="rubric-actions">
        <button
          className="rubric-check-button"
          onClick={handleCheck}
          disabled={loading || Boolean(loadingFile) || !assignmentText.trim() || !rubricText.trim()}
        >
          {loading ? "⏳ Analysing Your Assignment..." : "✨ Check My Assignment"}
        </button>

        <button
          className="rubric-reset-button"
          onClick={resetChecker}
          disabled={loading || Boolean(loadingFile)}
        >
          Clear All
        </button>
      </div>

      {loading && (
        <div className="rubric-loading">
          <div className="rubric-spinner" />
          <h3>AI is evaluating your assignment...</h3>
          <p>
            Comparing your work against the marking criteria. This may take
            a little while.
          </p>
        </div>
      )}

      {result && (
        <section className="rubric-results">
          <div className="rubric-results-heading">
            <div>
              <span className="rubric-result-tag">AI EVALUATION REPORT</span>
              <h2>Your Assignment Results</h2>
              <p>Review the feedback before submitting your assignment.</p>
            </div>
            <button
              className="rubric-reset-button"
              onClick={resetChecker}
            >
              New Evaluation
            </button>
          </div>

          <div className="rubric-score-grid">
            <div className="rubric-score-card">
              <span>Estimated Score</span>
              <strong>
                {result.estimatedScore ?? "N/A"}
                <small>/ 100</small>
              </strong>
            </div>
            <div className="rubric-score-card">
              <span>Estimated Grade</span>
              <strong>{result.estimatedGrade || "N/A"}</strong>
            </div>
            <div className="rubric-score-card">
              <span>Overall Assessment</span>
              <strong className="rubric-assessment">
                {result.overallAssessment || "Completed"}
              </strong>
            </div>
          </div>

          <div className="rubric-result-card">
            <h3>🧾 Overall Feedback</h3>
            <p>{result.overallFeedback || "No overall feedback provided."}</p>
          </div>

          <div className="rubric-result-card">
            <h3>📊 Criterion-by-Criterion Breakdown</h3>

            <div className="rubric-criteria-list">
              {result.criteria.map((item, index) => (
                <article className="rubric-criterion" key={index}>
                  <div className="rubric-criterion-top">
                    <h4>{item.name || `Criterion ${index + 1}`}</h4>
                    <strong>
                      {item.score ?? "N/A"} / {item.maxScore ?? "N/A"}
                    </strong>
                  </div>

                  <p>{item.feedback || "No feedback provided."}</p>

                  {item.improvement && (
                    <div className="rubric-tip">
                      <strong>💡 How to improve</strong>
                      <p>{item.improvement}</p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>

          <div className="rubric-feedback-grid">
            <div className="rubric-result-card">
              <h3>✅ Strengths</h3>
              {result.strengths?.length ? (
                <ul>
                  {result.strengths.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              ) : <p>No strengths listed.</p>}
            </div>

            <div className="rubric-result-card">
              <h3>⚠️ Areas to Improve</h3>
              {result.weaknesses?.length ? (
                <ul>
                  {result.weaknesses.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              ) : <p>No weaknesses listed.</p>}
            </div>
          </div>

          <div className="rubric-result-card">
            <h3>🔍 Missing Requirements</h3>
            {result.missingRequirements?.length ? (
              <ul>
                {result.missingRequirements.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p>No missing requirements identified by the AI.</p>
            )}
          </div>

          <div className="rubric-result-card">
            <h3>🚀 Priority Improvement Suggestions</h3>
            {result.recommendations?.length ? (
              <ol>
                {result.recommendations.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ol>
            ) : (
              <p>No additional recommendations provided.</p>
            )}
          </div>

          <p className="rubric-disclaimer">
            This is an AI-generated estimate, not an official grade.
            Actual marks are determined by your lecturer or institution.
            Always verify the feedback against your original rubric.
          </p>
        </section>
      )}
    </div>
  );
}
