import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { hrefFor } from "../../app/router";
import { appStore } from "../progress/store";
import { isIos } from "../pwa/pwaState";

/**
 * One-time tip on iPhone and iPad: Safari may clear site data, an export keeps it safe.
 * Hidden for good once dismissed (settings.iosBackupTipDismissed).
 */
export function IosBackupTip() {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!isIos(navigator.userAgent, navigator.maxTouchPoints)) return;
    void appStore.getSettings().then((settings) => setShow(!settings.iosBackupTipDismissed));
  }, []);

  if (!show) return null;
  const dismiss = () => {
    setShow(false);
    void appStore.saveSettings({ iosBackupTipDismissed: true });
  };
  return (
    <aside className="message message--info ios-tip" data-testid="ios-backup-tip">
      <p className="small">{t("settings.iosTip")}</p>
      <p className="settings-actions">
        <a className="button" href={hrefFor({ name: "settings" })} onClick={dismiss}>
          {t("settings.iosTipAction")}
        </a>
        <button type="button" onClick={dismiss}>
          {t("settings.dismiss")}
        </button>
      </p>
    </aside>
  );
}
