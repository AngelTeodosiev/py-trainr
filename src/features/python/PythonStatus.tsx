import { strings } from "../../strings";
import { usePythonStatus } from "./pythonRunner";

export function PythonStatus() {
  const { status, loadMs } = usePythonStatus();
  let text: string;
  switch (status) {
    case "ready":
      text =
        loadMs === undefined
          ? strings.status.ready
          : strings.status.readyIn((loadMs / 1000).toFixed(1));
      break;
    case "restarting":
      text = strings.status.restarting;
      break;
    case "failed":
      text = strings.status.failed;
      break;
    default:
      text = strings.status.loading;
  }
  return (
    <p
      className={`python-status python-status--${status}`}
      role="status"
      aria-live="polite"
      data-status={status}
    >
      <span aria-hidden="true">{status === "ready" ? "●" : "○"}</span> {text}
    </p>
  );
}
