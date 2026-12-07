// Phase 3: three languages. Switching is instant and keeps the lesson, the code, the results
// and the progress; the choice survives a reload; the first visit follows the browser language.
import { expect, test, type Page } from "@playwright/test";
import { openLesson, setCode, waitForPython } from "./helpers";

const HELLO = "01-first-steps/01-hello";

const switchTo = (page: Page, lang: "bg" | "en" | "fr") =>
  page.getByTestId(`language-${lang}`).click();

test("switching BG → EN → FR changes the UI, lesson text, module titles and test labels; code and progress stay", async ({
  page,
}) => {
  await openLesson(page, HELLO);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await setCode(page, 'print("my own code")');
  await page.getByTestId("check").click();
  await expect(page.getByTestId("check-summary")).toHaveText("✗ 1 of 1 tests failed.");
  await expect(page.locator("main")).toHaveAttribute("data-status", "in_progress");

  const expectations = [
    {
      lang: "bg",
      check: "Провери",
      title: "Първата ти програма",
      module: "Първи стъпки",
      summary: "✗ 1 от 1 теста не мина.",
      label: "Тест 1",
      docTitle: /научи Python/,
    },
    {
      lang: "en",
      check: "Check",
      title: "Your first program",
      module: "First steps",
      summary: "✗ 1 of 1 tests failed.",
      label: "Test 1",
      docTitle: /learn Python/,
    },
    {
      lang: "fr",
      check: "Vérifier",
      title: "Ton premier programme",
      module: "Premiers pas",
      summary: "✗ 1 test sur 1 a échoué.",
      label: "Test 1",
      docTitle: /apprends Python/,
    },
  ] as const;

  for (const expected of expectations) {
    await switchTo(page, expected.lang);
    await expect(page.locator("html")).toHaveAttribute("lang", expected.lang);
    await expect(page).toHaveTitle(expected.docTitle);
    await expect(page.getByTestId(`language-${expected.lang}`)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("check")).toContainText(expected.check);
    await expect(page.getByTestId("lesson-title")).toHaveText(expected.title);
    await expect(page.getByTestId("lesson-position")).toContainText(expected.module);
    // The results panel is re-labelled, not cleared.
    await expect(page.getByTestId("check-summary")).toHaveText(expected.summary);
    await expect(page.getByTestId("case-label")).toHaveText(expected.label);
    // The learner's code and progress are untouched.
    await expect(page.locator(".cm-content")).toContainText('print("my own code")');
    await expect(page.locator("main")).toHaveAttribute("data-status", "in_progress");
    await expect(page).toHaveURL(new RegExp(`#/lesson/${HELLO}$`));
  }

  // Module titles in the drawer follow the language too.
  await page.getByTestId("open-menu").click();
  await expect(page.getByTestId("module-title").nth(1)).toHaveText("Module 2 : Variables et types");
  await expect(
    page.locator(`[data-testid="drawer-lesson"][data-lesson-id="${HELLO}"]`),
  ).toContainText("Ton premier programme (En cours)");
});

test("the chosen language survives a reload", async ({ page }) => {
  await openLesson(page, HELLO);
  await switchTo(page, "fr");
  await expect(page.getByTestId("lesson-title")).toHaveText("Ton premier programme");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByTestId("lesson-title")).toHaveText("Ton premier programme");
  await expect(page.getByTestId("run")).toContainText("Exécuter");
});

test("Python's own message stays in English; the explanation and a note are translated", async ({
  page,
}) => {
  await openLesson(page, "01-first-steps/06-errors");
  await switchTo(page, "bg");
  await page.getByTestId("run").click();
  const error = page.getByTestId("python-error");
  await expect(error).toContainText("Синтактична грешка на ред 3");
  await expect(page.getByTestId("error-explanation")).toContainText("Python не разбра този ред");
  await error.locator("summary").click();
  await expect(page.getByTestId("python-messages-note")).toBeVisible();
  await expect(error.locator("pre")).toContainText("unterminated string literal");
});

test.describe("first visit with a French browser (fr-CA)", () => {
  test.use({ locale: "fr-CA" });

  test("opens in French", async ({ page }) => {
    await page.goto("./");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Apprends Python pas à pas");
    await waitForPython(page);
    await expect(page.getByTestId("python-status")).toContainText("Python est prêt");
  });
});

test.describe("first visit with a German browser (de-DE)", () => {
  test.use({ locale: "de-DE" });

  test("opens in English", async ({ page }) => {
    await page.goto("./");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Learn Python step by step");
  });
});

test("a fixture without French text falls back to English; one with French text uses it", async ({
  page,
}) => {
  await page.goto("./");
  await switchTo(page, "fr");
  await page.goto("./#/lesson/fixtures/class-counter");
  await expect(page.getByTestId("lesson-title")).toHaveText("A counter class");
  // The interface itself stays French.
  await expect(page.getByTestId("check")).toContainText("Vérifier");

  await page.goto("./#/lesson/fixtures/function-return");
  await expect(page.getByTestId("lesson-title")).toHaveText("Une fonction qui renvoie une valeur");
});
