// Interface language: i18next with the ui.json files from content/i18n/<lang>/ (docs/spec.md §5.6).
// All three are bundled (a few KB each), so switching the language is instant and needs no fetch.
import i18next from "i18next";
import { initReactI18next } from "react-i18next";

export const LANGUAGES = ["bg", "en", "fr"] as const;
export type Language = (typeof LANGUAGES)[number];
export const FALLBACK_LANGUAGE: Language = "en";

type Resource = Record<string, unknown>;

const uiFiles = import.meta.glob<Resource>("/content/i18n/*/ui.json", {
  eager: true,
  import: "default",
});

/** ui.json of each supported language that has one. */
export const uiResources: Partial<Record<Language, Resource>> = Object.fromEntries(
  LANGUAGES.flatMap((lang) => {
    const resource = uiFiles[`/content/i18n/${lang}/ui.json`];
    return resource ? [[lang, resource]] : [];
  }),
);

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}

/**
 * Saved setting → first browser language whose primary subtag we support (fr-CA → fr) → English.
 */
export function detectLanguage(saved: unknown, browserLanguages: readonly string[]): Language {
  if (isLanguage(saved)) return saved;
  for (const tag of browserLanguages) {
    const primary = tag.toLowerCase().split("-")[0];
    if (isLanguage(primary)) return primary;
  }
  return FALLBACK_LANGUAGE;
}

export const i18n = i18next.createInstance();

/** Keeps <html lang> and the document title in step with the language. */
function applyToDocument(lang: string): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  document.title = i18n.t("documentTitle");
}

export async function initI18n(language: Language): Promise<void> {
  await i18n.use(initReactI18next).init({
    resources: Object.fromEntries(
      Object.entries(uiResources).map(([lang, resource]) => [lang, { translation: resource }]),
    ),
    lng: language,
    fallbackLng: FALLBACK_LANGUAGE,
    supportedLngs: [...LANGUAGES],
    interpolation: { escapeValue: false }, // React escapes already
    returnNull: false,
  });
  i18n.on("languageChanged", applyToDocument);
  applyToDocument(language);
}

/** The language currently shown. */
export function currentLanguage(): Language {
  const lang = i18n.resolvedLanguage ?? i18n.language;
  return isLanguage(lang) ? lang : FALLBACK_LANGUAGE;
}
