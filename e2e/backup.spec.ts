import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { checkAndWait, openLesson, setCode } from "./helpers";

const LESSON = "01-first-steps/01-hello";
const lessonStatus = (page: import("@playwright/test").Page) =>
  page.locator(`[data-lesson-id="${LESSON}"]`);

test("export, then import with a confirmation, restores progress", async ({ page }) => {
  await openLesson(page, LESSON);
  await setCode(page, 'print("Hello, World!")');
  await checkAndWait(page, "passed");

  await page.goto("./#/settings");
  const downloadPromise = page.waitForEvent("download");
  await page.getByTestId("export").click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^py-trainr-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await download.path();
  const backup = JSON.parse(await readFile(file, "utf8"));
  expect(backup).toMatchObject({ app: "py-trainr", schemaVersion: 1 });
  expect(backup.data[`progress:${LESSON}`].status).toBe("solved");

  // Lose the progress, as if the browser had cleared it.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        // idb-keyval's default database; the app keeps it open, so clear it instead of deleting it.
        const open = indexedDB.open("keyval-store");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const transaction = open.result.transaction("keyval", "readwrite");
          transaction.objectStore("keyval").clear();
          transaction.oncomplete = () => resolve();
          transaction.onerror = () => reject(transaction.error);
        };
      }),
  );
  await page.reload();
  await openLesson(page, LESSON);
  await expect(lessonStatus(page)).toHaveAttribute("data-status", "not_started");

  // Cancelling the confirmation changes nothing.
  await page.goto("./#/settings");
  page.once("dialog", (dialog) => void dialog.dismiss());
  await page.getByTestId("import").setInputFiles(file);
  await page.goto(`./#/lesson/${LESSON}`);
  await expect(lessonStatus(page)).toHaveAttribute("data-status", "not_started");

  await page.goto("./#/settings");
  page.once("dialog", (dialog) => {
    expect(dialog.message()).toContain("lessons with progress: 1");
    void dialog.accept();
  });
  await page.getByTestId("import").setInputFiles(file);
  await expect(page.getByTestId("backup-message")).toContainText("The backup was restored.");
  await page.goto(`./#/lesson/${LESSON}`);
  await expect(lessonStatus(page)).toHaveAttribute("data-status", "solved");
});

test("a file from a newer version is refused before anything changes", async ({ page }) => {
  await page.goto("./#/settings");
  let asked = false;
  page.on("dialog", (dialog) => {
    asked = true;
    void dialog.dismiss();
  });
  await page.getByTestId("import").setInputFiles({
    name: "future.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ app: "py-trainr", schemaVersion: 99, exportedAt: "x", data: {} }),
    ),
  });
  await expect(page.getByTestId("backup-message")).toContainText("newer version");
  expect(asked).toBe(false);
});

test.describe("on an iPhone", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  });

  test("a one-time tip recommends a backup and the install steps are shown", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByTestId("ios-install")).toContainText("Add to Home Screen");
    const tip = page.getByTestId("ios-backup-tip");
    await expect(tip).toBeVisible();
    await tip.getByRole("button").click();
    await expect(tip).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId("ios-install")).toBeVisible();
    await expect(page.getByTestId("ios-backup-tip")).toHaveCount(0);
  });
});
