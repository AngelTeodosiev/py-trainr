import { describe, expect, it } from "vitest";
import {
  afterCheck,
  afterHint,
  afterRun,
  afterSolutionViewed,
  canShowSolution,
  countSolved,
  emptyProgress,
  hintsUnlocked,
} from "./progress";

const now = new Date("2026-12-07T10:00:00Z");

describe("progress", () => {
  it("starts not_started; the first Run moves it to in_progress", () => {
    const p = afterRun(emptyProgress(), now);
    expect(p.status).toBe("in_progress");
    expect(p.attempts).toBe(0);
    expect(p.updatedAt).toBe(now.toISOString());
  });

  it("counts every Check as an attempt and failed ones separately", () => {
    let p = afterCheck(emptyProgress(), false, now);
    expect(p).toMatchObject({ status: "in_progress", attempts: 1, failedChecks: 1 });
    p = afterCheck(p, true, now);
    expect(p).toMatchObject({ status: "solved", attempts: 2, failedChecks: 1 });
  });

  it("stays solved after a later failing Check or Run", () => {
    let p = afterCheck(emptyProgress(), true, now);
    p = afterCheck(p, false, now);
    p = afterRun(p, now);
    expect(p.status).toBe("solved");
  });

  it("unlocks hints after 2 failed Checks, not after 2 attempts", () => {
    let p = afterCheck(emptyProgress(), false, now);
    p = afterCheck(p, true, now);
    expect(hintsUnlocked(p)).toBe(false);
    p = afterCheck(p, false, now);
    expect(hintsUnlocked(p)).toBe(true);
  });

  it("reveals hints one at a time, at most 2, only when unlocked", () => {
    let p = afterHint(emptyProgress(), now);
    expect(p.hintsUsed).toBe(0);
    p = afterCheck(afterCheck(p, false, now), false, now);
    p = afterHint(p, now);
    expect(p.hintsUsed).toBe(1);
    expect(canShowSolution(p)).toBe(false);
    p = afterHint(afterHint(p, now), now);
    expect(p.hintsUsed).toBe(2);
    expect(canShowSolution(p)).toBe(true);
  });

  it("records solutionViewed only after both hints", () => {
    let p = afterSolutionViewed(emptyProgress(), now);
    expect(p.solutionViewed).toBe(false);
    p = afterCheck(afterCheck(p, false, now), false, now);
    p = afterSolutionViewed(afterHint(afterHint(p, now), now), now);
    expect(p.solutionViewed).toBe(true);
  });

  it("keeps a lesson solved when the solution was viewed", () => {
    let p = afterCheck(afterCheck(emptyProgress(), false, now), false, now);
    p = afterSolutionViewed(afterHint(afterHint(p, now), now), now);
    p = afterCheck(p, true, now);
    expect(p).toMatchObject({ status: "solved", solutionViewed: true });
  });

  it("counts solved lessons", () => {
    const solved = afterCheck(emptyProgress(), true, now);
    const map: Record<string, typeof solved> = { a: solved, b: emptyProgress() };
    expect(countSolved(["a", "b", "c"], (id) => map[id] ?? emptyProgress())).toBe(1);
  });
});
