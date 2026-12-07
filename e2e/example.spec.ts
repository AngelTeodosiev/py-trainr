import { expect, test } from "@playwright/test";
import { openLesson } from "./helpers";

const LESSON = "01-first-steps/03-comments";

test("the example is read only and Run example never touches the editor or progress", async ({
  page,
}) => {
  await openLesson(page, LESSON);
  const example = page.getByTestId("example");
  await expect(example.getByRole("heading")).toHaveText("Example — read only");
  // Not an editor: nothing in the example can be edited.
  await expect(example.locator(".cm-content, [contenteditable], textarea")).toHaveCount(0);

  const editorBefore = await page.locator(".cm-content").innerText();
  await page.getByTestId("run-example").click();
  await expect(page.getByTestId("example-output")).toHaveText("Welcome!");

  expect(await page.locator(".cm-content").innerText()).toBe(editorBefore);
  await expect(page.getByTestId("stdout")).toHaveCount(0);
  await expect(page.locator(`[data-lesson-id="${LESSON}"]`)).toHaveAttribute(
    "data-status",
    "not_started",
  );
});

test("on desktop the task sits directly above the editor", async ({ page }) => {
  await openLesson(page, LESSON);
  const task = page.getByTestId("task-workspace");
  await expect(task).toBeVisible();
  const taskBox = await task.boundingBox();
  const editorBox = await page.locator(".code-editor").boundingBox();
  expect(editorBox!.y).toBeGreaterThan(taskBox!.y + taskBox!.height - 1);
  expect(editorBox!.y - (taskBox!.y + taskBox!.height)).toBeLessThan(40);
  await expect(page.getByRole("tablist")).toHaveCount(0);
});
