/**
 * Pure marks-entry validation (PLAN.md 31.1's "marks validation" unit test,
 * and the new document's "do not allow obtained marks to exceed maximum
 * marks"). Kept separate from the server action that calls it so it's
 * directly unit-testable without a database or request context.
 */
export function validateMarksObtained(rawMarks: string, maxMarks: number): { valid: true } | { valid: false; error: string } {
  const marks = Number(rawMarks);
  if (Number.isNaN(marks)) {
    return { valid: false, error: `Marks must be a number between 0 and ${maxMarks}.` };
  }
  if (marks < 0 || marks > maxMarks) {
    return { valid: false, error: `Marks must be between 0 and ${maxMarks}.` };
  }
  return { valid: true };
}
