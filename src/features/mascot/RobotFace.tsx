import { FACES, type Mood } from "./faces";

/** Decorative: screen readers skip it and read the status text next to it. */
export function RobotFace({ mood }: { mood: Mood }) {
  return (
    <span className="robot-face" aria-hidden="true" data-testid="robot-face" data-mood={mood}>
      {FACES[mood]}
    </span>
  );
}
