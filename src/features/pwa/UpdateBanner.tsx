import { useState } from "react";
import { useTranslation } from "react-i18next";
import { pwaStore, usePwa } from "./pwaState";

/** Shown when a new version is waiting. It reloads only when the learner asks, after saving. */
export function UpdateBanner() {
  const { t } = useTranslation();
  const { updateWaiting } = usePwa();
  const [reloading, setReloading] = useState(false);
  if (!updateWaiting) return null;
  return (
    <div className="update-banner" role="status" data-testid="update-banner">
      <span>{t("pwa.updateAvailable")}</span>
      <button
        type="button"
        className="primary"
        disabled={reloading}
        onClick={() => {
          setReloading(true);
          void pwaStore.reload();
        }}
      >
        {t("pwa.reload")}
      </button>
    </div>
  );
}
