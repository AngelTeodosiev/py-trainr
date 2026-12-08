// Takes the screenshots for a pull request description from a running preview server:
//   npm run build && npm run preview   (in another terminal)
//   node scripts/screenshots.mjs [outDir]
// Not part of CI; the images are only for review.
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const BASE = "http://localhost:4173/py-trainr/";
const LESSON = `${BASE}#/lesson/01-first-steps/03-comments`;
const out = process.argv[2] ?? "docs/screenshots";
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const waitForPython = (page) =>
  page.waitForSelector('[data-testid="python-status"][data-status="ready"]', { timeout: 60_000 });

async function shoot(
  name,
  { viewport, locale = "en-US", url = LESSON, steps, colorScheme = "light" },
) {
  const page = await browser.newPage({
    viewport,
    locale,
    colorScheme,
    hasTouch: viewport.width < 768,
  });
  await page.goto(url);
  await waitForPython(page);
  if (steps) await steps(page);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${name}.png` });
  await page.close();
  console.log(`${out}/${name}.png`);
}

const desktop = { width: 1280, height: 800 };
const phone = { width: 375, height: 812 };

const passCheck = async (page) => {
  await page.getByTestId("run-example").click();
  await page.getByTestId("example-output").waitFor();
  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText(
    'print("Breakfast")\n# print("Second breakfast")\nprint("Lunch")  # 3 meals is plenty',
  );
  await page.getByTestId("check").click();
  await page.getByTestId("check-summary").waitFor();
};

for (const colorScheme of ["light", "dark"]) {
  await shoot(`desktop-home-${colorScheme}`, { viewport: desktop, url: BASE, colorScheme });
  await shoot(`desktop-lesson-${colorScheme}`, {
    viewport: desktop,
    colorScheme,
    steps: passCheck,
  });
  await shoot(`mobile-lesson-${colorScheme}`, { viewport: phone, locale: "bg-BG", colorScheme });
}
await shoot("mobile-home-dark", { viewport: phone, url: BASE, colorScheme: "dark" });
await shoot("mobile-code", {
  viewport: phone,
  locale: "bg-BG",
  steps: async (page) => {
    await page.getByTestId("tab-code").click();
    await page.locator(".cm-content").click();
  },
});
await shoot("mobile-result", {
  viewport: phone,
  locale: "fr-FR",
  steps: async (page) => {
    await page.getByTestId("tab-code").click();
    await page.getByTestId("check").click();
    await page.getByTestId("result-dot").waitFor();
    await page.getByTestId("tab-result").click();
  },
});
await shoot("settings", { viewport: phone, url: `${BASE}#/settings` });

await browser.close();
