import { supabase } from "../lib/supabaseClient.js";
import { DEFAULT_CATEGORY } from "../constants/categories";

export const BUCKET = "documents";
export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

// analysis_status values. New uploads are always "pending".
// (Align "ANALYSED" etc. with your own values when we build the AI step.)
export const DOCUMENT_STATUS = {
  NOT_ANALYSED: "pending",
  PROCESSING: "processing",
  ANALYSED: "analysed",
  FAILED: "failed",
};

export const STATUS_LABELS = {
  pending: "Not analysed yet",
  processing: "Analysing…",
  analysed: "AI analysed",
  failed: "Analysis failed",
};

// Turns Supabase errors into messages that say what to fix
function explain(error, fallback) {
  const msg = error?.message || "";
  if (error?.code === "PGRST205" || error?.code === "42P01") {
    return "The 'documents' table was not found in Supabase.";
  }
  if (error?.code === "PGRST204" || error?.code === "42703") {
    return `A column name in the code doesn't match your 'documents' table. (${msg})`;
  }
  if (error?.code === "23514") {
    return `The database rejected a value (check constraint). ${msg}`;
  }
  if (/bucket not found/i.test(msg)) {
    return "The 'documents' storage bucket was not found in Supabase.";
  }
  if (/exceeded the maximum allowed size/i.test(msg)) {
    return "The 'documents' bucket has a file size limit lower than 20 MB. Raise it in Supabase → Storage → documents settings.";
  }
  if (/mime type/i.test(msg)) {
    return "The 'documents' bucket doesn't allow PDF files. Check its allowed MIME types in Supabase.";
  }
  if (/row-level security|violates/i.test(msg)) {
    return "Supabase blocked this action (row-level security). Check your policies.";
  }
  return msg || fallback;
}

// Converts a database row into the object shape the pages already use
function toDocument(row) {
  const category = row.category || DEFAULT_CATEGORY;
  return {
    id: row.id,
    name: row.file_name,
    category,
    type: category, // older pages read `type`
    course: "", // your table has no course column
    size: row.file_size,
    uploadedAt: row.created_at,
    status: row.analysis_status,
    storagePath: row.file_path,
    analysisResult: row.analysis_result,
  };
}

// Quick checks when a file is chosen. Returns "" if the file is OK.
export function validateFile(file) {
  const looksLikePdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!looksLikePdf) return "Only PDF files are supported.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_FILE_SIZE) {
    return `File is too large (max ${MAX_FILE_SIZE / 1024 / 1024} MB).`;
  }
  return "";
}

// A collision-resistant file name (UUID). Falls back if crypto.randomUUID is unavailable.
const makeId = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

export async function listDocuments() {
  // Row-level security returns ONLY the signed-in user's rows
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(explain(error, "Could not load your documents."));
  return data.map(toDocument);
}

export async function uploadDocument(file, { category }) {
  // 1. Who is signed in? (checked with the Supabase server, not guessed)
  const { data: userData, error: userError } = await supabase.auth.getUser();
  const user = userData?.user;
  if (userError || !user) throw new Error("You need to be signed in to upload documents.");

  // 2. Validate the file
  const problem = validateFile(file);
  if (problem) throw new Error(problem);
  // Real PDFs start with "%PDF-". This catches renamed non-PDF files.
  if ((await file.slice(0, 5).text()) !== "%PDF-") {
    throw new Error("This file does not look like a valid PDF.");
  }

  // 3. Upload to the PRIVATE bucket at {user.id}/{uuid}.pdf
  //    upsert:false means an existing file can never be overwritten.
  const path = `${user.id}/${makeId()}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: "application/pdf", cacheControl: "3600", upsert: false });
  if (uploadError) throw new Error(explain(uploadError, "The file could not be uploaded."));

  // 4. Save the record. Only now that the file is safely in Storage.
  const { data, error: insertError } = await supabase
    .from("documents")
    .insert({
      user_id: user.id,
      file_name: file.name,
      file_path: path,
      file_size: file.size,
      file_type: "application/pdf",
      category: category || DEFAULT_CATEGORY,
      analysis_status: "pending",
    })
    .select()
    .single();

  // 5. If saving the record failed, try to remove the file so nothing is orphaned
  if (insertError) {
    const { data: removed, error: cleanupError } = await supabase.storage
      .from(BUCKET)
      .remove([path]);
    const cleanedUp = !cleanupError && removed && removed.length > 0;
    const base = explain(insertError, "The file uploaded but its details could not be saved.");
    throw new Error(
      cleanedUp
        ? `${base} The uploaded file was removed.`
        : `${base} The uploaded file could not be removed automatically (${path}). Delete it in Supabase → Storage.`
    );
  }

  return toDocument(data);
}

export async function deleteDocument(doc) {
  // File first, then the database row
  const { error: fileError } = await supabase.storage.from(BUCKET).remove([doc.storagePath]);
  if (fileError) throw new Error(explain(fileError, "Could not delete the file."));

  const { error } = await supabase.from("documents").delete().eq("id", doc.id);
  if (error) throw new Error(explain(error, "Could not delete the document record."));
}

export async function updateCategory(id, category) {
  const { data, error } = await supabase
    .from("documents")
    .update({ category })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(explain(error, "Could not change the category."));
  return toDocument(data);
}

// Temporary (10 minute) private link for previewing. This is NOT a public URL.
export async function getPreviewUrl(storagePath) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, 600);
  if (error) throw new Error(explain(error, "Could not load the preview."));
  return data.signedUrl;
}

export async function analyzeDocument(documentId) {
  const { data, error } = await supabase.functions.invoke(
    "analyze-document",
    {
      body: { documentId },
    }
  );

  if (error) {
    throw new Error(error.message || "Could not analyse document.");
  }

  if (!data?.success) {
    throw new Error(data?.error || "Document analysis failed.");
  }

  return data.analysis;
}