import { useTranslation } from "react-i18next";
import { pythonMood } from "../mascot/faces";
import { RobotFace } from "../mascot/RobotFace";
import { usePythonStatus } from "./pythonRunner";

/**
 * Python's state in the top bar. While Python loads, restarts or has failed, the text is shown, so
 * a learner knows why Run waits. Once it is ready, only the robot face stays visible; the text is
 * kept for screen readers.
 */
export function PythonStatus() {
  const { t } = useTranslation();
  const { status } = usePythonStatus();
  let text: string;
  switch (status) {
    case "ready":
      text = t("status.ready");
      break;
    case "restarting":
      text = t("status.restarting");
      break;
    case "failed":
      text = t("status.failed");
      break;
    default:
      text = t("status.loading");
  }
  return (
    <p
      className={`python-status python-status--${status}`}
      role="status"
      aria-live="polite"
      data-status={status}
      data-testid="python-status"
    >
      <RobotFace mood={pythonMood(status)} />{" "}
      <span className={status === "ready" ? "sr-only" : undefined}>{text}</span>
    </p>
  );
}
