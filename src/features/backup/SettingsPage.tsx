import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher, useLanguage } from "../../i18n/LanguageSwitcher";
import { flushPendingSaves } from "../progress/pendingSaves";
import { idbBackupStorage } from "../progress/store";
import { InstallButton } from "../pwa/InstallButton";
import { ThemeChoice } from "../theme/ThemeToggle";
import {
  backupFileName,
  createBackup,
  lessonCount,
  parseBackup,
  restoreBackup,
  type BackupError,
} from "./backup";

/** Set before the reload that follows a restore, so the page can confirm it once. */
const RESTORED_FLAG = "py-trainr:restored";

type Message = { kind: "success"; key: "restored" } | { kind: "error"; error: BackupError };

export function SettingsPage() {
  const { t } = useTranslation();
  const lang = useLanguage();
  const fileInputId = useId();
  const [message, setMessage] = useState<Message | undefined>(undefined);

  useEffect(() => {
    if (sessionStorage.getItem(RESTORED_FLAG) === null) return;
    sessionStorage.removeItem(RESTORED_FLAG);
    // Shown once after the reload that applied a restored backup.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessage({ kind: "success", key: "restored" });
  }, []);

  async function exportBackup() {
    await flushPendingSaves();
    const backup = await createBackup(idbBackupStorage);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = backupFileName(backup);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importBackup(file: File) {
    setMessage(undefined);
    const parsed = parseBackup(await file.text());
    if (!parsed.ok) {
      setMessage({ kind: "error", error: parsed.error });
      return;
    }
    const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(
      new Date(parsed.backup.exportedAt),
    );
    if (!window.confirm(t("settings.importConfirm", { date, count: lessonCount(parsed.backup) }))) {
      return;
    }
    await flushPendingSaves();
    await restoreBackup(idbBackupStorage, parsed.backup);
    // Progress, drafts and the language are read at start-up, so start again from the new data.
    sessionStorage.setItem(RESTORED_FLAG, "1");
    window.location.reload();
  }

  return (
    <main className="page settings">
      <h1>{t("settings.title")}</h1>

      <section>
        <h2>{t("settings.languageHeading")}</h2>
        <LanguageSwitcher />
      </section>

      <section>
        <h2>{t("theme.heading")}</h2>
        <ThemeChoice />
      </section>

      <section>
        <h2>{t("settings.appHeading")}</h2>
        <InstallButton />
      </section>

      <section id="backup">
        <h2>{t("settings.backupHeading")}</h2>
        <p>{t("settings.backupIntro")}</p>
        <p className="settings-actions">
          <button type="button" onClick={() => void exportBackup()} data-testid="export">
            ⇩ {t("settings.export")}
          </button>
          <input
            id={fileInputId}
            className="sr-only"
            type="file"
            accept="application/json,.json"
            data-testid="import"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void importBackup(file);
            }}
          />
          <label className="button" htmlFor={fileInputId}>
            ⇧ {t("settings.import")}
          </label>
        </p>
        <div aria-live="polite">
          {message?.kind === "success" && (
            <p className="message message--success" data-testid="backup-message">
              ✓ {t(`settings.${message.key}`)}
            </p>
          )}
          {message?.kind === "error" && (
            <p className="message message--error" data-testid="backup-message">
              ✗ {t(`settings.importError.${message.error}`)}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
