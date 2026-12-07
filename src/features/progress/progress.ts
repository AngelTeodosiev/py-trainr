// Progress rules (docs/spec.md §4.4, §5.4). Pure functions; storage lives in store.ts.

export type LessonStatus = "not_started" | "in_progress" | "solved";

export interface LessonProgress {
  status: LessonStatus;
  /** Number of Checks. */
  attempts: number;
  /** Number of Checks that did not pass. Hints unlock at HINT_UNLOCK_FAILED_CHECKS. */
  failedChecks: number;
  /** 0–2. */
  hintsUsed: number;
  solutionViewed: boolean;
  /** ISO time of the last change; empty when never touched. */
  updatedAt: string;
}

export const HINT_COUNT = 2;
export const HINT_UNLOCK_FAILED_CHECKS = 2;

export function emptyProgress(): LessonProgress {
  return {
    status: "not_started",
    attempts: 0,
    failedChecks: 0,
    hintsUsed: 0,
    solutionViewed: false,
    updatedAt: "",
  };
}

const started = (status: LessonStatus): LessonStatus =>
  status === "not_started" ? "in_progress" : status;

/** The first Run moves a lesson to in_progress. */
export function afterRun(progress: LessonProgress, now: Date): LessonProgress {
  return { ...progress, status: started(progress.status), updatedAt: now.toISOString() };
}

/** Every Check counts as an attempt; a pass makes the lesson solved for good. */
export function afterCheck(progress: LessonProgress, passed: boolean, now: Date): LessonProgress {
  return {
    ...progress,
    status: passed ? "solved" : started(progress.status),
    attempts: progress.attempts + 1,
    failedChecks: progress.failedChecks + (passed ? 0 : 1),
    updatedAt: now.toISOString(),
  };
}

export function hintsUnlocked(progress: LessonProgress): boolean {
  return progress.failedChecks >= HINT_UNLOCK_FAILED_CHECKS;
}

/** Reveal the next hint, if hints are unlocked and one is left. */
export function afterHint(progress: LessonProgress, now: Date): LessonProgress {
  if (!hintsUnlocked(progress) || progress.hintsUsed >= HINT_COUNT) return progress;
  return { ...progress, hintsUsed: progress.hintsUsed + 1, updatedAt: now.toISOString() };
}

/** The solution is the last resort: only after both hints. */
export function canShowSolution(progress: LessonProgress): boolean {
  return progress.hintsUsed >= HINT_COUNT;
}

export function afterSolutionViewed(progress: LessonProgress, now: Date): LessonProgress {
  if (!canShowSolution(progress) || progress.solutionViewed) return progress;
  return { ...progress, solutionViewed: true, updatedAt: now.toISOString() };
}

export function countSolved(
  lessonIds: readonly string[],
  progress: (id: string) => LessonProgress,
): number {
  return lessonIds.filter((id) => progress(id).status === "solved").length;
}
