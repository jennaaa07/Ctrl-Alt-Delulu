import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient"; 
import { analyzeDocument } from "../services/documentService"; 
import { hasContent, normalizeAnalysis, readStoredAnalysis } from "../utils/analysisParser"; 
import "../analysis.css";
import PageHeader from "../components/PageHeader";

const HUB_PATH = "/hub"; 
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LOADING_MESSAGES = [
  "Reading your document…",
  "Extracting important information…",
  "Identifying deadlines and requirements…",
  "Preparing your analysis…",
];

const inFlight = new Map(); 
const resultCache = new Map(); 

async function loadAnalysis(row) {
  const response = await analyzeDocument(row.id);
  if (import.meta.env.DEV) console.debug("[analysis] raw response from analyzeDocument:", response);

  let analysis = normalizeAnalysis(response);
  if (!hasContent(analysis)) {
    const { data: fresh } = await supabase.from("documents").select("*").eq("id", row.id).maybeSingle();
    analysis = readStoredAnalysis(fresh);
  }
  if (!hasContent(analysis)) {
    throw new Error("The analysis finished, but no readable information came back. Please try again.");
  }
  return analysis;
}

function runAnalysis(row) {
  if (inFlight.has(row.id)) return inFlight.get(row.id);
  const request = loadAnalysis(row)
    .then((analysis) => {
      resultCache.set(row.id, analysis);
      return analysis;
    })
    .finally(() => inFlight.delete(row.id));
  inFlight.set(row.id, request);
  return request;
}

export default function AnalysisResult({ onAnalysed }) {
  const { documentId } = useParams(); 
  const location = useLocation();
  const startRequested = location.state?.startAnalysis === true;

  const [attempt, setAttempt] = useState(0); 
  const [state, setState] = useState({
    phase: startRequested ? "analysing" : "fetching",
    doc: null,
    analysis: null,
    error: "",
  });

  const onAnalysedRef = useRef(onAnalysed);
  useEffect(() => {
    onAnalysedRef.current = onAnalysed;
  });

  useEffect(() => {
    let ignore = false; 

    async function run() {
      if (!UUID_PATTERN.test(documentId || "")) {
        setState({ phase: "invalid", doc: null, analysis: null, error: "" });
        return;
      }

      const userWantsAnalysis = attempt > 0 || startRequested;

      setState((prev) => ({
        phase: userWantsAnalysis ? "analysing" : "fetching",
        doc: attempt === 0 ? null : prev.doc,
        analysis: null,
        error: "",
      }));

      const { data: row, error: loadError } = await supabase
        .from("documents")
        .select("*")
        .eq("id", documentId)
        .maybeSingle();
      if (ignore) return;

      if (loadError) {
        setState({ phase: "error", doc: null, analysis: null, error: loadError.message || "Could not load the document." });
        return;
      }
      if (!row) {
        setState({ phase: "notfound", doc: null, analysis: null, error: "" });
        return;
      }

      if (attempt === 0) {
        const saved = readStoredAnalysis(row) ?? resultCache.get(row.id) ?? null;
        if (saved) {
          setState({ phase: "success", doc: row, analysis: saved, error: "" });
          return;
        }
        if (!startRequested) {
          setState({ phase: "notanalysed", doc: row, analysis: null, error: "" });
          return;
        }
      }

      setState({ phase: "analysing", doc: row, analysis: null, error: "" });
      try {
        const analysis = await runAnalysis(row);
        if (ignore) return;
        setState({ phase: "success", doc: row, analysis, error: "" });
        onAnalysedRef.current?.(); 
      } catch (err) {
        if (!ignore) {
          setState({ phase: "error", doc: row, analysis: null, error: err.message || "The analysis failed." });
        }
      }
    }

    run();
    return () => {
      ignore = true;
    };
  }, [documentId, attempt, startRequested]);

  const { phase, doc, analysis, error } = state;
  const analyseAgain = () => setAttempt((n) => n + 1);

  return (
    <div className="analysis-page">
      <div className="analysis-topbar">
        <Link to={HUB_PATH} className="btn secondary">← Back to Document Hub</Link>
        {phase === "success" && (
          <button className="btn secondary" onClick={analyseAgain} title="Runs the AI analysis again">
            ↻ Re-analyse
          </button>
        )}
      </div>

      {phase === "fetching" && (
        <div className="card an-message" role="status">
          <div className="an-spinner" />
          <p className="muted">Loading document…</p>
        </div>
      )}

      {phase === "analysing" && <LoadingScreen fileName={doc?.file_name ?? doc?.name} />}

      {phase === "notanalysed" && (
        <MessagePanel icon="🧾" title="This document hasn't been analysed yet">
          No saved analysis was found. Running the analysis uses AI and may take a little while.
          <button className="btn primary" onClick={analyseAgain}>Analyse this document</button>
        </MessagePanel>
      )}

      {phase === "invalid" && (
        <MessagePanel icon="🔗" title="Invalid document link">
          This link doesn't point to a valid document. Go back to the Document Hub and choose a document.
        </MessagePanel>
      )}

      {phase === "notfound" && (
        <MessagePanel icon="🔍" title="Document not found">
          We couldn't find this document. It may have been deleted, or it may belong to a different account.
        </MessagePanel>
      )}

      {phase === "error" && (
        <MessagePanel icon="⚠️" title={doc ? "Analysis failed" : "Something went wrong"}>
          <span className="an-error-text">{error}</span>
          <button className="btn primary" onClick={analyseAgain}>
            {doc ? "Retry Analysis" : "Try again"}
          </button>
        </MessagePanel>
      )}

      {phase === "success" && <ResultView doc={doc} analysis={analysis} />}
    </div>
  );
}

function LoadingScreen({ fileName }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % LOADING_MESSAGES.length), 3500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="card analysis-loading" role="status" aria-live="polite">
      <div className="scan-doc">
        📄
        <div className="scan-line" />
      </div>
      <h2 key={index} className="loading-message">{LOADING_MESSAGES[index]}</h2>
      {fileName && <p className="muted an-file">{fileName}</p>}
      <div className="an-bar"><div className="an-bar-fill" /></div>
      <p className="muted small">
        The AI is reading your PDF. This can take a little while, so please keep this page open.
      </p>
    </div>
  );
}

function MessagePanel({ icon, title, children }) {
  return (
    <div className="card an-message">
      <div className="an-message-icon">{icon}</div>
      <h2>{title}</h2>
      <p className="muted">{children}</p>
    </div>
  );
}

export function ResultView({ doc, analysis: a }) {
  const fileName = doc.file_name ?? doc.name ?? "Untitled document";
  const title = a.title || fileName;
  const docType = a.type || doc.category;

  const hasSubmission = a.submissionFormat || a.submissionMethod || a.submissionNotes;
  const hasAssessment = a.totalMarks || a.rubric.length > 0;

  return (
    <>
      <div className="an-hero">
        <div className="an-hero-icon">📑</div>
        <div className="an-hero-text">
          <h1>{title}</h1>
          <p>{fileName}</p>
        </div>
      </div>

      <div className="an-top">
        <Section icon="📋" title="Document Overview">
          <dl className="an-info">
            <InfoRow label="Document title" value={title} />
            <InfoRow label="Document type" value={docType} />
            <InfoRow label="Subject / Course" value={a.course} />
          </dl>
        </Section>

        <Section icon="⏰" title="Important Deadline" className="an-deadline">
          <dl className="an-info">
            <InfoRow label="Date" value={formatDeadlineDate(a.deadlineDate)} big />
            <InfoRow label="Time" value={a.deadlineTime} big />
          </dl>
        </Section>
      </div>

      <div className="an-grid">
        <div className="an-col">
          {a.summary && (
            <Section icon="✨" title="AI Summary">
              <p className="an-text">{a.summary}</p>
            </Section>
          )}
          {a.description && (
            <Section icon="📝" title="Description">
              <p className="an-text">{a.description}</p>
            </Section>
          )}
          {a.objectives.length > 0 && (
            <Section icon="🎯" title="Learning Objectives">
              <ItemList items={a.objectives} variant="bullets" />
            </Section>
          )}
          {a.requirements.length > 0 && (
            <Section icon="✅" title="Requirements">
              <ItemList items={a.requirements} variant="checklist" />
            </Section>
          )}
          {a.instructions.length > 0 && (
            <Section icon="🧭" title="Instructions">
              <ItemList items={a.instructions} variant="steps" ordered />
            </Section>
          )}
          {a.deliverables.length > 0 && (
            <Section icon="📦" title="Deliverables">
              <ItemList items={a.deliverables} variant="bullets" />
            </Section>
          )}
        </div>

        <div className="an-col">
          {hasSubmission && (
            <Section icon="📤" title="Submission Details">
              <dl className="an-info">
                <InfoRow label="Format" value={a.submissionFormat} />
                <InfoRow label="Method" value={a.submissionMethod} />
                {a.submissionNotes && <InfoRow label="Details" value={a.submissionNotes} />}
              </dl>
            </Section>
          )}
          {hasAssessment && (
            <Section icon="🏆" title="Assessment Information">
              <dl className="an-info">
                <InfoRow label="Total marks" value={a.totalMarks} />
              </dl>
              {a.rubric.length > 0 && (
                <>
                  <h3 className="an-subtitle">Rubric criteria</h3>
                  <ItemList items={a.rubric} variant="bullets" />
                </>
              )}
            </Section>
          )}
        </div>
      </div>

      <p className="muted small an-disclaimer">
        This analysis was generated by AI from your PDF. Always double-check important dates and
        requirements against the original document.
      </p>
    </>
  );
}

function formatDeadlineDate(value) {
  if (!value) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
  }
  return value;
}

function Section({ icon, title, className = "", children }) {
  return (
    <section className={`card an-section ${className}`}>
      <h2><span aria-hidden="true">{icon}</span> {title}</h2>
      {children}
    </section>
  );
}

function InfoRow({ label, value, big }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={big ? "an-big" : ""}>
        {value ? value : <span className="not-specified">Not specified</span>}
      </dd>
    </div>
  );
}

function ItemList({ items, variant, ordered }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={`an-list an-${variant}`}>
      {items.map((text, i) => (
        <li key={i}><span>{text}</span></li>
      ))}
    </Tag>
  );
}