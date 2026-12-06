const NOT_A_VALUE = /^(not specified|n\/a|none|null|unknown|-+)$/i;

const isBlank = (v) =>
  v === undefined ||
  v === null ||
  (typeof v === "string" && v.trim() === "") ||
  (Array.isArray(v) && v.length === 0);

function pick(obj, keys) {
  if (!obj || typeof obj !== "object") return undefined;
  for (const key of keys) {
    if (!isBlank(obj[key])) return obj[key];
  }
  return undefined;
}

function cleanText(v) {
  if (typeof v === "number") return String(v);
  if (typeof v !== "string") return undefined;
  const text = v.trim();
  return text && !NOT_A_VALUE.test(text) ? text : undefined;
}

function itemText(item) {
  if (item === null || item === undefined) return "";
  if (typeof item === "string" || typeof item === "number") return String(item).trim();
  if (typeof item === "object") {
    const name = cleanText(pick(item, ["criterion", "criteria", "name", "title", "requirement", "item", "text"]));
    const detail = cleanText(pick(item, ["description", "details"]));
    const marks = cleanText(pick(item, ["marks", "weight", "weighting", "points", "score", "percentage"]));
    const main = name || detail || "";
    const extra = name && detail && detail !== name ? `: ${detail}` : "";
    const score = marks ? ` (${marks})` : "";
    return `${main}${score}${extra}`.trim();
  }
  return "";
}

function toList(v) {
  if (isBlank(v)) return [];
  if (Array.isArray(v)) return v.map(itemText).filter(Boolean);
  if (typeof v === "string") {
    return v
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
      .filter((line) => line && !NOT_A_VALUE.test(line));
  }
  if (typeof v === "object") {
    return Object.entries(v)
      .map(([key, value]) => `${key}: ${itemText(value)}`)
      .filter((line) => !line.endsWith(": "));
  }
  return [];
}

function parseJsonText(text) {
  const cleaned = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
  }
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
    }
  }
  return null;
}

const KNOWN_KEYS = [
  "summary", "ai_summary", "aiSummary", "description", "requirements", "deadline",
  "important_deadline", "deliverables", "instructions", "learning_objectives",
  "learningObjectives", "submission_details", "assessment_information", "title", "document_title",
];

function unwrap(raw) {
  let value = raw;
  for (let i = 0; i < 4; i++) {
    if (typeof value === "string") {
      value = parseJsonText(value);
      if (value === null) return null;
    }
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;

    const errorText = typeof value.error === "string" ? value.error : value.error?.message;
    if (errorText) throw new Error(errorText);
    if (value.success === false) throw new Error(value.message || "The analysis failed.");

    if (KNOWN_KEYS.some((key) => !isBlank(value[key]))) return value; 
    const inner = value.analysis ?? value.result ?? value.data ?? value.analysis_result;
    if (isBlank(inner)) return value;
    value = inner;
  }
  return value && typeof value === "object" ? value : null;
}

function readDeadline(data) {
  const d = pick(data, ["important_deadline", "importantDeadline", "deadline", "due_date", "dueDate"]);
  let date;
  let time;
  if (d && typeof d === "object") {
    date = cleanText(pick(d, ["date", "due_date", "deadline_date"]));
    time = cleanText(pick(d, ["time", "due_time", "deadline_time"]));
  } else if (d) {
    date = cleanText(d);
  }
  date = date || cleanText(pick(data, ["deadline_date", "due_date", "dueDate"]));
  time = time || cleanText(pick(data, ["deadline_time", "due_time", "dueTime"]));
  return { date, time };
}

function readSubmission(data) {
  const sub = pick(data, ["submission_details", "submissionDetails", "submission"]);
  const isObject = sub && typeof sub === "object";
  return {
    format:
      cleanText(isObject ? pick(sub, ["format", "submission_format"]) : undefined) ||
      cleanText(pick(data, ["submission_format", "submissionFormat"])),
    method:
      cleanText(isObject ? pick(sub, ["method", "submission_method"]) : undefined) ||
      cleanText(pick(data, ["submission_method", "submissionMethod"])),
    notes: typeof sub === "string" ? cleanText(sub) : undefined,
  };
}

function readAssessment(data) {
  const ass = pick(data, ["assessment_information", "assessmentInformation", "assessment"]);
  const isObject = ass && typeof ass === "object";
  return {
    marks:
      cleanText(isObject ? pick(ass, ["total_marks", "totalMarks", "marks"]) : undefined) ||
      cleanText(pick(data, ["total_marks", "totalMarks"])),
    rubric: toList(
      (isObject ? pick(ass, ["rubric_criteria", "rubricCriteria", "rubric", "criteria"]) : undefined) ??
        pick(data, ["rubric_criteria", "rubricCriteria", "rubric"])
    ),
  };
}

export function normalizeAnalysis(raw) {
  const data = unwrap(raw);
  if (!data) return null;
  const deadline = readDeadline(data);
  const submission = readSubmission(data);
  const assessment = readAssessment(data);
  return {
    title: cleanText(pick(data, ["title", "document_title", "documentTitle", "name"])),
    type: cleanText(pick(data, ["document_type", "documentType", "type"])),
    course: cleanText(pick(data, ["course", "subject", "course_name", "courseName", "subject_course"])),
    deadlineDate: deadline.date,
    deadlineTime: deadline.time,
    description: cleanText(pick(data, ["description"])),
    objectives: toList(pick(data, ["learning_objectives", "learningObjectives", "objectives"])),
    requirements: toList(pick(data, ["requirements", "key_requirements"])),
    instructions: toList(pick(data, ["instructions", "steps"])),
    deliverables: toList(pick(data, ["deliverables"])),
    submissionFormat: submission.format,
    submissionMethod: submission.method,
    submissionNotes: submission.notes,
    totalMarks: assessment.marks,
    rubric: assessment.rubric,
    summary: cleanText(pick(data, ["ai_summary", "aiSummary", "summary"])),
  };
}

export const hasContent = (a) =>
  Boolean(a) && Object.values(a).some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v)));

export function readStoredAnalysis(row) {
  if (!row || isBlank(row.analysis_result)) return null;
  try {
    const result = normalizeAnalysis(row.analysis_result);
    return hasContent(result) ? result : null;
  } catch {
    return null; 
  }
}

export function canViewAnalysis(doc) {
  if (!doc) return false;
  const status = doc.status ?? doc.analysis_status;
  if (status === "analysed") return true;
  return Boolean(readStoredAnalysis({ analysis_result: doc.analysisResult ?? doc.analysis_result }));
}

export function canExtractTasks(doc) {
  if (!doc) return false;
  const status = doc.status ?? doc.analysis_status;
  if (status !== "analysed") return false;
  return Boolean(readStoredAnalysis({ analysis_result: doc.analysisResult ?? doc.analysis_result }));
}