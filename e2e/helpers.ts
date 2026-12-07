import { expect, type Page } from "@playwright/test";

export async function waitForPython(page: Page) {
  await expect(page.getByRole("status")).toContainText("Python ready", { timeout: 60_000 });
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
  await page.keyboard.insertText(code);
}

export const run = (page: Page) => page.getByRole("button", { name: "Run" }).click();
export const check = (page: Page) => page.getByRole("button", { name: "Check" }).click();

/** Check and wait for the summary line to appear. */
export async function checkAndWait(page: Page, expected: "passed" | "failed") {
  await check(page);
  await expect(page.getByTestId("check-summary")).toContainText(
    expected === "passed" ? "All tests passed" : "failed",
  );
}
