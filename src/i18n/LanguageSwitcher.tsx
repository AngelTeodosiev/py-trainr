import { useTranslation } from "react-i18next";
import { appStore } from "../features/progress/store";
import { currentLanguage, i18n, LANGUAGES, type Language } from "./i18n";

/** The language shown now; components using it re-render on every switch. */
export function useLanguage(): Language {
  useTranslation(); // subscribes to languageChanged
  return currentLanguage();
}

/** Switch everything at once, without a reload, and remember the choice. */
export async function setLanguage(lang: Language): Promise<void> {
  await i18n.changeLanguage(lang);
  await appStore.saveSettings({ language: lang });
}

/** BG | EN | FR in the top bar. Each button is named in its own language. */
export function LanguageSwitcher() {
  const { t } = useTranslation();
  const current = useLanguage();
  return (
    <div className="language-switcher" role="group" aria-label={t("language.switcherLabel")}>
      {LANGUAGES.map((lang) => (
        <button
          key={lang}
          type="button"
          lang={lang}
          aria-pressed={lang === current}
          // The visible code comes first so the accessible name contains it (WCAG 2.5.3).
          aria-label={`${lang.toUpperCase()}, ${i18n.getFixedT(lang)("language.name")}`}
          data-testid={`language-${lang}`}
          onClick={() => void setLanguage(lang)}
        >
          {lang.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
