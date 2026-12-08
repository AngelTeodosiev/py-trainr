import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { appStore, type Settings } from "./features/progress/store";
import { registerPwa } from "./features/pwa/registerPwa";
import { pythonRunner } from "./features/python/pythonRunner";
import { isThemeSetting } from "./features/theme/theme";
import { themeStore } from "./features/theme/themeStore";
import { detectLanguage, initI18n } from "./i18n/i18n";
import "./fonts.css";
import "./theme.css";
import "./index.css";

// Start loading Python immediately; reading and typing stay available meanwhile.
pythonRunner.start();
registerPwa();

async function start(): Promise<void> {
  const settings: Settings = await appStore.getSettings().catch(() => ({}));
  // Before the first render; until then theme.css follows the system setting.
  themeStore.set(isThemeSetting(settings.theme) ? settings.theme : "system");
  await initI18n(detectLanguage(settings.language, navigator.languages ?? [navigator.language]));
  createRoot(document.getElementById("root") as HTMLElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void start();
