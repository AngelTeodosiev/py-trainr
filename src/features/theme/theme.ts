// Light / dark theme (docs/ux.md §7). The setting is stored in settings.theme; "system" follows
// prefers-color-scheme. The resolved theme is written to <html data-theme>, which src/theme.css reads.
// No DOM access at import time, so the unit tests run in Node; the app's instance is in themeStore.ts.

export type ThemeSetting = "system" | "light" | "dark";
export type Theme = "light" | "dark";

export const THEME_SETTINGS: readonly ThemeSetting[] = ["system", "light", "dark"];

const DARK_QUERY = "(prefers-color-scheme: dark)";

/** The browser chrome color for each theme: the app bar's surface color (src/theme.css). */
export const THEME_COLOR: Record<Theme, string> = { light: "#ffffff", dark: "#262626" };

export function isThemeSetting(value: unknown): value is ThemeSetting {
  return typeof value === "string" && (THEME_SETTINGS as readonly string[]).includes(value);
}

export function resolveTheme(setting: ThemeSetting, systemPrefersDark: boolean): Theme {
  if (setting === "system") return systemPrefersDark ? "dark" : "light";
  return setting;
}

/** The top-bar toggle cycles System → Light → Dark → System. */
export function nextThemeSetting(setting: ThemeSetting): ThemeSetting {
  const index = THEME_SETTINGS.indexOf(setting);
  return THEME_SETTINGS[(index + 1) % THEME_SETTINGS.length] as ThemeSetting;
}

interface ThemeEnvironment {
  root: HTMLElement;
  matchMedia: (query: string) => MediaQueryList;
}

/** Holds the setting, keeps <html data-theme> in step and tells React about changes. */
export class ThemeStore {
  private setting: ThemeSetting = "system";
  private readonly listeners = new Set<() => void>();
  private readonly media: MediaQueryList;

  constructor(private readonly env: ThemeEnvironment) {
    this.media = env.matchMedia(DARK_QUERY);
    this.media.addEventListener("change", () => {
      if (this.setting === "system") this.apply();
    });
  }

  getSetting = (): ThemeSetting => this.setting;

  getTheme(): Theme {
    return resolveTheme(this.setting, this.media.matches);
  }

  /** Applies a setting; call before the first render so the page never flashes the wrong theme. */
  set(setting: ThemeSetting): void {
    this.setting = setting;
    this.apply();
    for (const listener of this.listeners) listener();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private apply(): void {
    const theme = this.getTheme();
    this.env.root.dataset.theme = theme;
    const meta = this.env.root.ownerDocument.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", THEME_COLOR[theme]);
  }
}
