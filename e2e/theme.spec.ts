// Phase 4b: light and dark themes, the saved choice, and the robot faces.
import { expect, test, type Page } from "@playwright/test";
import { checkAndWait, openLesson, setCode, waitForPython } from "./helpers";

const HELLO = "01-first-steps/01-hello";

const html = (page: Page) => page.locator("html");
const bodyBackground = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body.parentElement as HTMLElement).backgroundColor);

test("the theme follows the system until the learner chooses one", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("./");
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  expect(await bodyBackground(page)).toBe("rgb(26, 26, 26)"); // near-black gray
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#262626");

  await page.emulateMedia({ colorScheme: "light" });
  await expect(html(page)).toHaveAttribute("data-theme", "light");
  expect(await bodyBackground(page)).toBe("rgb(244, 246, 250)");
});

test("the toggle cycles System → Light → Dark, and the choice survives a reload", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("./");
  const toggle = page.getByTestId("theme-toggle");
  await expect(toggle).toHaveAttribute("data-theme-setting", "system");
  await expect(toggle).toHaveAccessibleName("Theme: System. Switch to Light");

  await toggle.click();
  await expect(toggle).toHaveAttribute("data-theme-setting", "light");
  await toggle.click();
  await expect(toggle).toHaveAttribute("data-theme-setting", "dark");
  await expect(html(page)).toHaveAttribute("data-theme", "dark");

  // A manual choice wins over the system setting, also after a reload.
  await page.reload();
  await expect(toggle).toHaveAttribute("data-theme-setting", "dark");
  await expect(html(page)).toHaveAttribute("data-theme", "dark");

  // The settings page offers the same choice.
  await page.goto("./#/settings");
  await expect(page.getByTestId("theme-dark")).toBeChecked();
  await page.getByTestId("theme-system").check();
  await expect(html(page)).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.getByTestId("theme-system")).toBeChecked();
});

test("switching the theme keeps the code and restyles the editor", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openLesson(page, HELLO);
  await setCode(page, 'print("kept")');
  const editor = page.locator(".cm-editor");
  const editorBg = () => editor.evaluate((el) => getComputedStyle(el).backgroundColor);
  await expect.poll(editorBg).toBe("rgb(255, 255, 255)");

  const toggle = page.getByTestId("theme-toggle");
  await toggle.click(); // System → Light: no visible change
  await expect(toggle).toHaveAttribute("data-theme-setting", "light");
  await toggle.click(); // Light → Dark
  await expect(toggle).toHaveAttribute("data-theme-setting", "dark");
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  await expect.poll(editorBg).toBe("rgb(38, 38, 38)"); // dark surface #262626
  await expect(page.locator(".cm-content")).toHaveText('print("kept")');
});

test("robot faces follow the state and are hidden from screen readers", async ({ page }) => {
  await page.goto("./");
  await waitForPython(page);
  await expect(page.getByTestId("python-status").getByTestId("robot-face")).toHaveAttribute(
    "data-mood",
    "idle",
  );

  await openLesson(page, HELLO);
  const resultsFace = page.locator(".results h2").getByTestId("robot-face");
  await expect(resultsFace).toHaveAttribute("data-mood", "idle");
  // The face is not part of the heading's name.
  await expect(page.getByRole("heading", { name: "Output", exact: true })).toBeVisible();

  await setCode(page, 'print("nope")');
  await checkAndWait(page, "failed");
  await expect(resultsFace).toHaveAttribute("data-mood", "failed");
  await expect(resultsFace).toHaveText("{'o'}");
  await checkAndWait(page, "failed");
  await page.getByTestId("hint-button").click();
  await expect(page.getByTestId("hint").getByTestId("robot-face")).toHaveText("{'?'}");

  await setCode(page, 'print("Hello, World!")');
  await checkAndWait(page, "passed");
  await expect(resultsFace).toHaveAttribute("data-mood", "passed");
  await expect(resultsFace).toHaveText("{^_^}");

  for (const face of await page.getByTestId("robot-face").all()) {
    await expect(face).toHaveAttribute("aria-hidden", "true");
  }
});
