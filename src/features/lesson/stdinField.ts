// The "answers for input()" field only helps when the code reads input. Showing it in every lesson
// confused learners (Phase 4b acceptance check), so a lesson shows it only if the lesson has stdin
// or the code in the editor calls input(. The scratchpad always shows it.

/** True when the code calls input( somewhere, even in a comment: a false positive only shows the field. */
export function callsInput(code: string): boolean {
  return /\binput\s*\(/.test(code);
}
