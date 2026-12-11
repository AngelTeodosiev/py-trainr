import { useTranslation } from "react-i18next";
import { RobotFace } from "../mascot/RobotFace";
import { pwaStore, usePwa } from "./pwaState";

/**
 * "Offline" badge without network. Once the app and Python are cached, "Ready offline" is kept for
 * screen readers only: the home page already says the app works offline after the first visit.
 */
export function NetworkStatus() {
  const { t } = useTranslation();
  const state = usePwa();
  const readyOffline = state.shellCached && state.pythonCached;
  if (!state.online) {
    return (
      <p className="network-status network-status--offline" role="status" data-testid="offline">
        <RobotFace mood="offline" /> {t("pwa.offline")}
        {!pwaStore.readyOffline && <span className="sr-only"> · {t("pwa.notCached")}</span>}
      </p>
    );
  }
  if (!readyOffline) return null;
  return (
    <p className="network-status network-status--ready sr-only" data-testid="ready-offline">
      {t("pwa.readyOffline")}
    </p>
  );
}
