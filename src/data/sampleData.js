import { daysFromNow } from "../utils/helpers";

// ⚠️ SAMPLE DATA ONLY. These are not real deadlines.
export const sampleDocuments = [
  { id: 1, name: "Database Systems - Assignment 1 Brief.pdf", type: "Assignment Brief", course: "Database Systems", size: 482000, uploadedAt: daysFromNow(-5) },
  { id: 2, name: "Web Development - Course Outline.pdf", type: "Course Outline", course: "Web Development", size: 1250000, uploadedAt: daysFromNow(-12) },
  { id: 3, name: "Software Engineering - Group Project Guide.pdf", type: "Assignment Brief", course: "Software Engineering", size: 730000, uploadedAt: daysFromNow(-2) },
];

export const sampleTasks = [
  { id: 1, title: "Submit ER diagram draft", course: "Database Systems", dueDate: daysFromNow(2), priority: "High", completed: false },
  { id: 2, title: "Read Chapter 5 (Normalisation)", course: "Database Systems", dueDate: daysFromNow(4), priority: "Medium", completed: false },
  { id: 3, title: "Build portfolio homepage", course: "Web Development", dueDate: daysFromNow(9), priority: "Medium", completed: false },
  { id: 4, title: "Team meeting: project proposal", course: "Software Engineering", dueDate: daysFromNow(1), priority: "High", completed: false },
  { id: 5, title: "Quiz 1 revision", course: "Web Development", dueDate: daysFromNow(-3), priority: "Low", completed: true },
  { id: 6, title: "Write project reflection", course: "Software Engineering", dueDate: "", priority: "Low", completed: false },
];