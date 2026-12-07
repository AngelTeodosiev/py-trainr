import { beforeAll, describe, expect, it } from "vitest";
import { detectLanguage, i18n, initI18n, LANGUAGES, uiResources } from "./i18n";

/** Dotted paths of every string leaf. */
function leafKeys(node: unknown, prefix = ""): string[] {
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    typeof value === "object" && value !== null
      ? leafKeys(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;
const keysOf = (lang: string) => leafKeys(uiResources[lang as keyof typeof uiResources]);
const baseKeys = (lang: string) =>
  new Set(keysOf(lang).map((key) => key.replace(PLURAL_SUFFIX, "")));

beforeAll(async () => {
  await initI18n("en");
});

describe("ui.json", () => {
  it.each(LANGUAGES)("%s exists", (lang) => {
    expect(uiResources[lang]).toBeDefined();
  });

  it.each(LANGUAGES.filter((lang) => lang !== "en"))("%s has the same keys as en", (lang) => {
    expect([...baseKeys(lang)].sort()).toEqual([...baseKeys("en")].sort());
  });

  it.each(LANGUAGES)("%s has every plural form its language needs", (lang) => {
    const plurals = new Set(
      keysOf("en")
        .filter((key) => PLURAL_SUFFIX.test(key))
        .map((key) => key.replace(PLURAL_SUFFIX, "")),
    );
    const categories = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
    const keys = new Set(keysOf(lang));
    for (const base of plurals) {
      for (const category of categories) expect(keys).toContain(`${base}_${category}`);
    }
  });
});

describe("interpolation and plurals", () => {
  const cases = {
    en: {
      failedOne: "1 of 3 tests failed.",
      failedTwo: "2 of 3 tests failed.",
      position: "Module 1: First steps · Lesson 2 of 6",
      progress: "3 / 12",
      ready: "Python ready (loaded in 4.9 s)",
    },
    bg: {
      failedOne: "1 от 3 теста не мина.",
      failedTwo: "2 от 3 теста не минаха.",
      position: "Модул 1: First steps · Урок 2 от 6",
      progress: "3 / 12",
      ready: "Python е готов (зареден за 4,9 s)",
    },
    fr: {
      failedOne: "1 test sur 3 a échoué.",
      failedTwo: "2 tests sur 3 ont échoué.",
      // OQLF: a non-breaking space before the colon.
      position: `Module 1${String.fromCharCode(0xa0)}: First steps · Leçon 2 sur 6`,
      progress: "3 / 12",
      ready: "Python est prêt (chargé en 4,9 s)",
    },
  };

  it.each(Object.entries(cases))("renders in %s", (lang, expected) => {
    const t = i18n.getFixedT(lang);
    expect(t("results.someFailed", { count: 1, total: 3 })).toBe(expected.failedOne);
    expect(t("results.someFailed", { count: 2, total: 3 })).toBe(expected.failedTwo);
    expect(
      t("nav.lessonPosition", { module: 1, moduleTitle: "First steps", lesson: 2, total: 6 }),
    ).toBe(expected.position);
    expect(t("nav.moduleProgress", { solved: 3, total: 12 })).toBe(expected.progress);
    expect(t("status.readyIn", { seconds: 4.9 })).toBe(expected.ready);
  });

  it("falls back to English for a missing key", () => {
    i18n.addResource("en", "translation", "test.onlyEn", "English only");
    expect(i18n.getFixedT("fr")("test.onlyEn")).toBe("English only");
  });
});

describe("detectLanguage", () => {
  it("prefers the saved setting", () => {
    expect(detectLanguage("fr", ["bg-BG"])).toBe("fr");
  });

  it("uses the first supported browser language, by primary subtag", () => {
    expect(detectLanguage(undefined, ["fr-CA", "en"])).toBe("fr");
    expect(detectLanguage(undefined, ["de-DE", "bg"])).toBe("bg");
    expect(detectLanguage(undefined, ["BG"])).toBe("bg");
  });

  it("falls back to English", () => {
    expect(detectLanguage(undefined, ["de-DE"])).toBe("en");
    expect(detectLanguage(undefined, [])).toBe("en");
    expect(detectLanguage("xx", ["es"])).toBe("en");
  });
});
