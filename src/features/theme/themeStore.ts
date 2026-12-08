import { useSyncExternalStore } from "react";
import { appStore } from "../progress/store";
import { ThemeStore, type ThemeSetting } from "./theme";

export const themeStore = new ThemeStore({
  root: document.documentElement,
  matchMedia: (query) => window.matchMedia(query),
});

export function useThemeSetting(): ThemeSetting {
  return useSyncExternalStore(themeStore.subscribe, themeStore.getSetting);
}

/** Applies the choice at once and saves it in settings.theme. */
export function chooseTheme(setting: ThemeSetting): Promise<void> {
  themeStore.set(setting);
  return appStore.saveSettings({ theme: setting });
}
