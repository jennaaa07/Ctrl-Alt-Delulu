import { useCallback, useEffect, useState } from "react";
import * as documentService from "../services/documentService";

export default function useDocuments(userId) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!userId) {
      setDocuments([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setDocuments(await documentService.listDocuments());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    reload();
  }, [reload]);

  // These three throw on failure so the screen that called them can show the error
  async function uploadDocument(file, details, onProgress) {
    const doc = await documentService.uploadDocument(file, details, onProgress);
    setDocuments((prev) => [doc, ...prev]);
    return doc;
  }

  async function removeDocument(doc) {
    await documentService.deleteDocument(doc);
    setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
  }

  async function changeCategory(doc, category) {
    const updated = await documentService.updateCategory(doc.id, category);
    setDocuments((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
  }

  return { 
    documents,
    loading,
    error,
    reload,
    uploadDocument,
    removeDocument,
    analyzeDocument,
   };
}

async function analyzeDocument(doc) {
  // Immediately show the processing status
  setDocuments((prev) =>
    prev.map((d) =>
      d.id === doc.id ? { ...d, status: "processing" } : d
    )
  );

  try {
    // Call Gemini through the Supabase Edge Function
    const analysis = await documentService.analyzeDocument(doc.id);

    // Update the document after successful analysis
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              status: "analysed",
              analysisResult: analysis,
            }
          : d
      )
    );

    return analysis;
  } catch (err) {
    // Show failed status if analysis fails
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === doc.id ? { ...d, status: "failed" } : d
      )
    );

    throw err;
  }
}