export const CATEGORIES = [
  "Assignment Brief",
  "Assignment Rubric",
  "Course Outline",
  "Lecture Notes",
  "Other Documents",
];

export const DEFAULT_CATEGORY = "Other Documents";
export const categoryClass = (category) =>
  "cat-" + category.toLowerCase().replace(/\s+/g, "-");