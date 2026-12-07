import { expect, test, type Page } from "@playwright/test";

async function openLesson(page: Page) {
  await page.goto("./");
  await expect(page.getByRole("status")).toContainText("Python ready", { timeout: 60_000 });
}

/** Replace the editor content. insertText avoids auto-indent and bracket closing. */
async function setCode(page: Page, code: string) {
  const editor = page.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText(code);
}

const run = (page: Page) => page.getByRole("button", { name: "Run" }).click();
const check = (page: Page) => page.getByRole("button", { name: "Check" }).click();

test("edit, run and check the sq lesson until it passes", async ({ page }) => {
  await openLesson(page);

  await setCode(page, 'def sq(x):\n    return x * x\n\nprint("sq(4) =", sq(4))\n');
  await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("sq(4) = 16\n");

  await check(page);
  await expect(page.getByTestId("check-summary")).toContainText("All tests passed");
  await expect(page.getByTestId("check-case")).toHaveCount(3);
  await expect(page.locator('[data-testid="check-case"][data-passed="false"]')).toHaveCount(0);
});

test("a wrong sq shows Expected 9 and Actual 6", async ({ page }) => {
  await openLesson(page);
  await setCode(page, "def sq(x):\n    return x * 2\n");
  await check(page);
  const firstCase = page.getByTestId("check-case").first();
  await expect(firstCase).toHaveAttribute("data-passed", "false");
  await expect(firstCase.locator("td").nth(1)).toHaveText("9");
  await expect(firstCase.locator("td").nth(2)).toHaveText("6");
});

test("print and input() with stdin", async ({ page }) => {
  await openLesson(page);
  await setCode(page, 'print("hi")\n');
  await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("hi\n");

  await setCode(page, 'name = input()\nprint("Hello, " + name)\n');
  await page.getByLabel("Input for input()").fill("Ana");
  await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("Hello, Ana\n");
});

test("syntax and runtime errors are reported, not crashes", async ({ page }) => {
  await openLesson(page);
  await setCode(page, "print(");
  await run(page);
  const error = page.getByTestId("python-error");
  await expect(error).toHaveAttribute("data-kind", "syntax");
  await expect(error).toContainText("Syntax error on line 1");

  await setCode(page, "1/0");
  await run(page);
  await expect(error).toHaveAttribute("data-kind", "runtime");
  await expect(error).toContainText("ZeroDivisionError");
});

test("an endless loop times out, the UI stays responsive and the next run works", async ({
  page,
}) => {
  await openLesson(page);
  await setCode(page, "while True:\n    pass\n");
  const started = Date.now();
  await run(page);
  // The UI keeps responding while the worker is busy.
  await expect(page.getByLabel("Input for input()")).toBeEditable();
  await expect(page.getByTestId("runner-error")).toHaveAttribute("data-code", "timeout", {
    timeout: 10_000,
  });
  const elapsed = Date.now() - started;
  expect(elapsed).toBeGreaterThanOrEqual(1_900);
  expect(elapsed).toBeLessThan(6_000);
  // The code is kept.
  await expect(page.locator(".cm-content")).toContainText("while True:");

  await setCode(page, 'print("after timeout")\n');
  await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("after timeout\n", { timeout: 60_000 });
});

test("variables do not leak from one run to the next", async ({ page }) => {
  await openLesson(page);
  await setCode(page, "secret = 42\nprint(secret)\n");
  await run(page);
  await expect(page.getByTestId("stdout")).toHaveText("42\n");

  await setCode(page, "print(secret)\n");
  await run(page);
  await expect(page.getByTestId("python-error")).toContainText("NameError");
});
