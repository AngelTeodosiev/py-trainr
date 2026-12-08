import { useTranslation } from "react-i18next";
import { pythonMood } from "../mascot/faces";
import { RobotFace } from "../mascot/RobotFace";
import { usePythonStatus } from "./pythonRunner";

export function PythonStatus() {
  const { t } = useTranslation();
  const { status, loadMs } = usePythonStatus();
  let text: string;
  switch (status) {
    case "ready":
      text =
        loadMs === undefined
          ? t("status.ready")
          : t("status.readyIn", { seconds: Math.round(loadMs / 100) / 10 });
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
      <RobotFace mood={pythonMood(status)} /> {text}
    </p>
  );
}
