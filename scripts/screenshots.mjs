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

async function shoot(name, { viewport, locale = "en-US", url = LESSON, steps }) {
  const page = await browser.newPage({ viewport, locale, hasTouch: viewport.width < 768 });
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

await shoot("desktop-lesson", {
  viewport: desktop,
  steps: async (page) => {
    await page.getByTestId("run-example").click();
    await page.getByTestId("example-output").waitFor();
  },
});
await shoot("mobile-lesson", { viewport: phone, locale: "bg-BG" });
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
