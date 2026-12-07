import { expect, type Page } from "@playwright/test";

/** Waits for Python to be ready, whatever the interface language. */
export async function waitForPython(page: Page) {
  await expect(page.getByTestId("python-status")).toHaveAttribute("data-status", "ready", {
    timeout: 60_000,
  });
}

export async function openLesson(page: Page, id: string) {
  await page.goto(`./#/lesson/${id}`);
  await expect(page.locator(`[data-lesson-id="${id}"]`)).toBeVisible();
  await waitForPython(page);
}

/** Replace the editor content. insertText avoids auto-indent and bracket closing. */
export async function setCode(page: Page, code: string) {
  const editor = page.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("ControlOrMeta+A");
  // Firefox rejects insertText(""), so an empty editor is made by deleting the selection.
  if (code === "") await page.keyboard.press("Backspace");
  else await page.keyboard.insertText(code);
}

export const run = (page: Page) => page.getByTestId("run").click();
export const check = (page: Page) => page.getByTestId("check").click();

/** Check and wait for the summary line to report the expected result. */
export async function checkAndWait(page: Page, expected: "passed" | "failed") {
  await check(page);
  await expect(page.getByTestId("check-summary")).toHaveAttribute(
    "data-passed",
    String(expected === "passed"),
  );
}
