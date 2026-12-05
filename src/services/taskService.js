// Builds task objects from information the STUDENT HAS CONFIRMED.
//
// `confirmedItems` will come from a future review screen where the student
// checks what the AI found and clicks "Confirm". This function never makes up
// titles, deadlines or priorities: if an item has no deadline, the task has
// no deadline.
//
// LATER (Supabase): insert these into a "tasks" table instead of returning them.
export function buildConfirmedTasks(documentId, confirmedItems) {
  return confirmedItems.map((item, index) => ({
    id: Date.now() + index,
    title: item.title,
    course: item.course || "",
    dueDate: item.dueDate || "", // empty = no deadline known
    priority: item.priority || "", // empty = not set
    completed: false,
    documentId, // links the task back to its source document
    source: "confirmed_document",
  }));
}