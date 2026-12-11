// Phase 2: lesson engine, hints, progress, navigation, scratchpad, fixtures end to end.
import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { check, checkAndWait, openLesson, run, setCode, waitForPython } from "./helpers";

const HELLO = "01-first-steps/01-hello";
const PRINT_MANY = "01-first-steps/02-print-many";

const course = JSON.parse(readFileSync("content/course.json", "utf8")) as {
  modules: { lessons: string[] }[];
};
const LESSONS = course.modules.flatMap((module) => module.lessons);

test("first lesson: two wrong answers unlock a hint, a correct one solves it, progress survives reload", async ({
  page,
}) => {
  // First visit: Home offers lesson 1.
  await page.goto("./");
  await page.getByTestId("start").click();
  await expect(page).toHaveURL(new RegExp(`#/lesson/${HELLO}$`));
  await waitForPython(page);

  const hint = page.getByRole("button", { name: /Hint/ });
  await expect(hint).toBeDisabled();

  await setCode(page, 'print("Hello World!")');
  await checkAndWait(page, "failed");
  await expect(hint).toBeDisabled();
  await expect(page.getByTestId("stuck-prompt")).toHaveCount(0);

  await setCode(page, 'print("hello, world!")');
  await checkAndWait(page, "failed");
  await expect(hint).toBeEnabled();
  await expect(page.getByTestId("stuck-prompt")).toBeVisible();

  await hint.click();
  await expect(page.getByTestId("hint")).toHaveCount(1);
  await expect(page.getByTestId("stuck-prompt")).toHaveCount(0);

  await setCode(page, 'print("Hello, World!")');
  await checkAndWait(page, "passed");
  await expect(page.locator("main")).toHaveAttribute("data-status", "solved");
  await expect(page.getByTestId("why-it-matters")).toBeVisible();
  const next = page.getByTestId("next-lesson");
  await expect(next).toHaveClass(/primary/);

  await next.click();
  await expect(page).toHaveURL(new RegExp(`#/lesson/${PRINT_MANY}$`));
  await expect(page.locator(`[data-lesson-id="${PRINT_MANY}"]`)).toBeVisible();

  // A draft in lesson 2 is saved after ~500 ms.
  await setCode(page, 'print("draft kept")');
  await page.waitForTimeout(900);

  await page.reload();
  await expect(page).toHaveURL(new RegExp(`#/lesson/${PRINT_MANY}$`));
  await expect(page.locator(".cm-content")).toContainText('print("draft kept")');

  await page.getByRole("button", { name: "Open the course menu" }).click();
  await expect(
    page.locator(`[data-testid="drawer-lesson"][data-lesson-id="${HELLO}"]`),
  ).toHaveAttribute("data-status", "solved");
  await expect(
    page.locator(`[data-testid="drawer-lesson"][data-lesson-id="${HELLO}"]`),
  ).toContainText("Solved");
  await expect(page.getByTestId("module-progress").first()).toHaveText(
    `1 / ${course.modules[0]!.lessons.length}`,
  );

  // Home now offers to continue where we left off.
  await page.goto("./#/");
  await expect(page.getByTestId("continue")).toContainText("Several lines");
});

test("hint 1, hint 2, then Show solution; solutionViewed survives reload", async ({ page }) => {
  await openLesson(page, PRINT_MANY);
  await checkAndWait(page, "failed"); // starter code counts down the wrong way
  await checkAndWait(page, "failed");

  const hint = page.getByRole("button", { name: /Hint/ });
  await hint.click();
  await hint.click();
  await expect(page.getByTestId("hint")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Both hints shown" })).toBeDisabled();

  await page.getByTestId("show-solution").click();
  await expect(page.getByTestId("solution")).toContainText('print("Liftoff!")');

  await page.reload();
  await expect(page.getByTestId("solution")).toBeVisible();
  await expect(page.getByTestId("hint")).toHaveCount(2);
});

test("Reset asks first, then restores the starter code and clears the draft", async ({ page }) => {
  await openLesson(page, HELLO);
  await setCode(page, 'print("mine")');
  await page.waitForTimeout(700);

  page.once("dialog", (dialog) => void dialog.dismiss());
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.locator(".cm-content")).toContainText('print("mine")');

  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.locator(".cm-content")).toContainText("# Write your code below");

  await page.reload();
  await expect(page.locator(".cm-content")).toContainText("# Write your code below");
});

test("Run uses the stdin field (pre-filled); Check uses the lesson's stdin", async ({ page }) => {
  await openLesson(page, "02-variables/04-convert");
  const stdin = page.getByLabel("Answers for input()");
  await expect(stdin).toHaveValue("15\n");

  await setCode(page, 'age = int(input())\nprint("In 10 years you will be " + str(age + 10))\n');
  await stdin.fill("30");
  await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("In 10 years you will be 40\n");

  // Check ignores the field and runs the lesson's own cases (15, 7 and a hidden one).
  await checkAndWait(page, "passed");
  await expect(page.getByTestId("check-case")).toHaveCount(3);
});

test("common errors get a plain-language explanation and collapsible details", async ({ page }) => {
  await openLesson(page, "01-first-steps/06-errors");
  await run(page);
  const error = page.getByTestId("python-error");
  await expect(error).toContainText("Syntax error on line 3");
  await expect(page.getByTestId("error-explanation")).toContainText("Python could not understand");
  const details = error.locator("details");
  await expect(details).not.toHaveAttribute("open", "");
  await details.locator("summary").click();
  await expect(details.locator("pre")).toContainText("unterminated string literal");
});

test("Ctrl/Cmd+Enter goes to the next lesson after a pass", async ({ page }) => {
  await openLesson(page, HELLO);
  await setCode(page, 'print("Hello, World!")');
  await checkAndWait(page, "passed");
  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page).toHaveURL(new RegExp(`#/lesson/${PRINT_MANY}$`));
});

test("all lessons are reachable from the drawer and with Previous / Next", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Open the course menu" }).click();
  const lessons = page.getByTestId("drawer-lesson");
  await expect(lessons).toHaveCount(LESSONS.length);
  await lessons.last().getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`#/lesson/${LESSONS.at(-1)}$`));
  await expect(page.getByTestId("next-lesson")).toHaveCount(0);

  for (let i = 0; i < LESSONS.length - 1; i++)
    await page.getByRole("link", { name: /Previous/ }).click();
  await expect(page).toHaveURL(new RegExp(`#/lesson/${HELLO}$`));
  await expect(page.getByRole("link", { name: /Previous/ })).toHaveCount(0);
});

test("the input() field shows only when the lesson or the code needs it", async ({ page }) => {
  // No stdin and no input( in the code: no field.
  await openLesson(page, HELLO);
  const stdin = page.getByTestId("stdin");
  await expect(stdin).toHaveCount(0);

  // Typing input( shows it, and Run reads from it; removing the call hides it again.
  await setCode(page, "print(input())");
  await stdin.fill("Ana");
  await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("Ana\n");
  await setCode(page, 'print("hi")');
  await expect(stdin).toHaveCount(0);

  // A lesson with its own stdin shows it, whatever the code says.
  await openLesson(page, "02-variables/04-convert");
  await setCode(page, 'print("hi")');
  await expect(stdin).toHaveValue("15\n");

  // The scratchpad always has it.
  await page.goto("./#/scratchpad");
  await expect(page.getByLabel("Answers for input()")).toBeVisible();
});

test("scratchpad runs code with stdin and keeps both after reload", async ({ page }) => {
  await page.goto("./#/scratchpad");
  await waitForPython(page);
  await setCode(page, "n = int(input())\nprint(n * 2)\n");
  await page.getByLabel("Answers for input()").fill("21");
  await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("42\n");

  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.locator(".cm-content")).toContainText("n = int(input())");
  await expect(page.getByLabel("Answers for input()")).toHaveValue("21");
});

test("assert messages of a custom check follow the interface language", async ({ page }) => {
  await openLesson(page, "fixtures/custom-is-even");
  await setCode(page, "def is_even(n):\n    return n % 2\n");
  await checkAndWait(page, "failed");
  const cases = page.getByTestId("check-case");
  await expect(cases.first()).toContainText("The function returns True for an even number");

  // Switching the language re-labels the shown result without a new Check.
  await page.getByTestId("language-bg").click();
  await expect(cases.first()).toContainText("За четно число функцията връща True");
  await expect(cases.first()).not.toContainText("msg.");
});

// Fixtures exercise class, custom, tuple and set checks through the real UI and worker.
const fixtures = readdirSync("content/fixtures").map(
  (file) =>
    JSON.parse(readFileSync(`content/fixtures/${file}`, "utf8")) as {
      id: string;
      solution: string;
      mistakes: string[];
    },
);

for (const fixture of fixtures) {
  test(`fixture ${fixture.id}: solution passes, a typical mistake fails`, async ({ page }) => {
    await openLesson(page, fixture.id);
    await setCode(page, fixture.mistakes[0] as string);
    await check(page);
    await expect(page.getByTestId("check-summary")).toContainText("failed");
    await setCode(page, fixture.solution);
    await checkAndWait(page, "passed");
  });
}

test("home lists every module with its lesson count from course.json and links to its first lesson", async ({
  page,
}) => {
  await page.goto("./");
  const modules = page.getByTestId("home-module");
  await expect(modules).toHaveCount(course.modules.length);
  for (const [index, module] of course.modules.entries()) {
    await expect(modules.nth(index).getByTestId("home-module-count")).toContainText(
      String(module.lessons.length),
    );
  }
  await expect(page.getByTestId("home-lesson-total")).toContainText(String(LESSONS.length));

  const last = course.modules.length - 1;
  await modules.nth(last).getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`#/lesson/${course.modules[last]?.lessons[0] ?? ""}$`));
});
