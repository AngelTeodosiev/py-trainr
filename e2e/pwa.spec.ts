import { expect, test } from "@playwright/test";
import { checkAndWait, openLesson, setCode, waitForPython } from "./helpers";

test("serves an installable manifest with the Py-TrainR icons", async ({ request }) => {
  const response = await request.get("manifest.webmanifest");
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest).toMatchObject({
    name: "Py-TrainR",
    short_name: "Py-TrainR",
    start_url: "/py-trainr/",
    scope: "/py-trainr/",
    display: "standalone",
    theme_color: "#001B3D",
    background_color: "#001B3D",
  });
  const purposes = manifest.icons.map((icon: { purpose: string }) => icon.purpose);
  expect(purposes).toContain("maskable");
  for (const icon of manifest.icons as { src: string }[]) {
    expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
  }
});

test("after one visit, a lesson opens, runs and is checked offline", async ({
  page,
  context,
  browserName,
}) => {
  // WebKit in Playwright does not support service workers.
  test.skip(browserName === "webkit", "No service workers in Playwright WebKit");

  await openLesson(page, "01-first-steps/01-hello");
  await expect(page.getByTestId("ready-offline")).toBeAttached({ timeout: 60_000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId("offline")).toBeVisible();
  await expect(page.locator('[data-lesson-id="01-first-steps/01-hello"]')).toBeVisible();
  await waitForPython(page);

  await setCode(page, 'print("Hello, World!")');
  await checkAndWait(page, "passed");
  await context.setOffline(false);
});
