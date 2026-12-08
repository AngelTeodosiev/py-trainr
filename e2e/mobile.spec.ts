import { expect, test } from "@playwright/test";
import { checkAndWait, openLesson, setCode } from "./helpers";

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

const LESSON = "01-first-steps/01-hello";

test("Lesson, Code and Result tabs keep the code, cursor and results", async ({ page }) => {
  await openLesson(page, LESSON);
  const tabs = page.getByRole("tablist");
  await expect(tabs.getByRole("tab")).toHaveCount(3);

  // The Lesson tab ends with the task and a button to the code.
  await expect(page.getByTestId("task-lesson")).toBeVisible();
  await expect(page.locator(".cm-content")).toBeHidden();
  await page.getByTestId("task-lesson").getByRole("button").click();
  await expect(page.getByTestId("tab-code")).toHaveAttribute("aria-selected", "true");

  await setCode(page, 'print("Hello, World!")');
  // Leave the cursor after "Hello", then type there after switching tabs.
  await page.keyboard.press("End");
  for (let i = 0; i < ', World!")'.length; i++) await page.keyboard.press("ArrowLeft");

  await page.getByTestId("run").click();
  await expect(page.getByTestId("result-dot")).toBeVisible();

  await page.getByTestId("tab-result").click();
  await expect(page.getByTestId("result-dot")).toHaveCount(0);
  await expect(page.getByTestId("stdout")).toContainText("Hello, World!");

  await page.getByTestId("tab-lesson").click();
  await page.getByTestId("tab-code").click();
  await page.locator(".cm-content").focus();
  await page.keyboard.insertText("!");
  await expect(page.locator(".cm-content")).toContainText('print("Hello!, World!")');

  // The earlier result is still there.
  await page.getByTestId("tab-result").click();
  await expect(page.getByTestId("stdout")).toContainText("Hello, World!");
});

test("the tabs work from the keyboard", async ({ page }) => {
  await openLesson(page, LESSON);
  const lesson = page.getByTestId("tab-lesson");
  const code = page.getByTestId("tab-code");
  const result = page.getByTestId("tab-result");

  // Each tab and its panel point at each other.
  for (const tab of [lesson, code, result]) {
    const panel = page.locator(`[id="${await tab.getAttribute("aria-controls")}"]`);
    await expect(panel).toHaveAttribute("role", "tabpanel");
    await expect(panel).toHaveAttribute("aria-labelledby", (await tab.getAttribute("id"))!);
  }

  // Only the selected tab is in the Tab order.
  await expect(lesson).toHaveAttribute("tabindex", "0");
  await expect(code).toHaveAttribute("tabindex", "-1");

  await lesson.focus();
  for (const [key, selected] of [
    ["ArrowRight", code],
    ["ArrowRight", result],
    ["ArrowRight", lesson],
    ["ArrowLeft", result],
    ["Home", lesson],
    ["End", result],
  ] as const) {
    await page.keyboard.press(key);
    await expect(selected).toBeFocused();
    await expect(selected).toHaveAttribute("aria-selected", "true");
    await expect(selected).toHaveAttribute("tabindex", "0");
  }
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
});

test("Run and Check sit in a fixed bottom bar", async ({ page }) => {
  await openLesson(page, LESSON);
  const viewport = page.viewportSize();
  for (const id of ["run", "check"]) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box, id).not.toBeNull();
    expect(box!.y + box!.height).toBeGreaterThan(viewport!.height - 80);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByTestId("tab-code").click();
  await setCode(page, 'print("Hello, World!")');
  await checkAndWait(page, "passed");
});

test("the key helper bar has 7 keys that fit a 375 px screen", async ({ page }) => {
  await openLesson(page, LESSON);
  await page.getByTestId("tab-code").click();
  await page.locator(".cm-content").click();
  const bar = page.getByRole("toolbar");
  await expect(bar.getByRole("button")).toHaveText(["⇥", ":", "()", "[]", '""', "=", "_"]);
  const overflow = await bar.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  for (const height of await bar
    .getByRole("button")
    .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().height))) {
    expect(height).toBeGreaterThanOrEqual(44);
  }
});

test("the key helper bar inserts symbols without leaving the editor", async ({ page }) => {
  await openLesson(page, LESSON);
  await page.getByTestId("tab-code").click();
  await setCode(page, "");
  await expect(page.getByRole("toolbar")).toBeVisible();
  for (const key of ["tab", "underscore", "equals", "colon"]) {
    await page.getByTestId(`key-${key}`).tap();
  }
  await expect(page.locator(".cm-content")).toHaveText("    _=:");
  await expect(page.locator(".cm-content")).toBeFocused();
});

test("a pair key inserts both characters and puts the cursor between them", async ({ page }) => {
  await openLesson(page, LESSON);
  await page.getByTestId("tab-code").click();
  await setCode(page, "");
  // print("Hi") from pair keys: the typed text lands inside each pair.
  await page.keyboard.insertText("print");
  await page.getByTestId("key-parens").tap();
  await page.getByTestId("key-quotes").tap();
  await page.keyboard.insertText("Hi");
  await expect(page.locator(".cm-content")).toHaveText('print("Hi")');

  await setCode(page, "x = ");
  await page.getByTestId("key-brackets").tap();
  await page.keyboard.insertText("1, 2");
  await expect(page.locator(".cm-content")).toHaveText("x = [1, 2]");
  await expect(page.locator(".cm-content")).toBeFocused();
});

test("touch targets in the tabs and the bottom bar are at least 44 px", async ({ page }) => {
  await openLesson(page, LESSON);
  for (const locator of [page.getByRole("tab"), page.locator(".mobile-actions button")]) {
    for (const box of await locator.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().height),
    )) {
      expect(box).toBeGreaterThanOrEqual(44);
    }
  }
});
