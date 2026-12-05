// Possible states of an uploaded document.
// Only "uploaded" exists today. The others are placeholders for later steps.
export const DOCUMENT_STATUS = {
  UPLOADED: "uploaded", // file added, nothing has read it yet
  // PROCESSING: "processing",  (future: AI is reading the file)
  // READY_FOR_REVIEW: "ready_for_review",  (future: AI suggestions waiting for the student)
  // CONFIRMED: "confirmed",  (future: student approved the extracted info)
};

// Text shown to the student for each status
export const STATUS_LABELS = {
  uploaded: "Uploaded · not analysed yet",
};

// Creates a document record for the uploaded file.
//
// RIGHT NOW: this only builds an object in memory. The file is NOT sent
// anywhere and NOT read by AI.
//
// LATER (Supabase): inside this function you will
//   1. upload `file` to a Supabase Storage bucket,
//   2. insert a row into a "documents" table (with the logged-in user's id),
//   3. return that saved row.
// It is `async` already so the pages won't need to change.
export async function uploadDocument(file, { type, course }) {
  return {
    id: Date.now(),
    name: file.name,
    size: file.size,
    type,
    course,
    uploadedAt: new Date().toISOString().split("T")[0],
    status: DOCUMENT_STATUS.UPLOADED,
  };
}