import { useTranslation } from "react-i18next";
import { isIos, pwaStore, usePwa } from "./pwaState";

/**
 * "Install the app" when the browser offers installation; on iOS, which has no install prompt,
 * a short instruction instead. Nothing once the app is installed.
 */
export function InstallButton() {
  const { t } = useTranslation();
  const { installPrompt, standalone } = usePwa();
  if (standalone) return null;
  if (installPrompt) {
    return (
      <button type="button" data-testid="install" onClick={() => void pwaStore.install()}>
        {t("pwa.install")}
      </button>
    );
  }
  if (isIos(navigator.userAgent, navigator.maxTouchPoints)) {
    return (
      <p className="small muted" data-testid="ios-install">
        {t("pwa.iosInstall")}
      </p>
    );
  }
  return null;
}
