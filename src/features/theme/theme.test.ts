import { describe, expect, it } from "vitest";
import {
  isThemeSetting,
  nextThemeSetting,
  resolveTheme,
  THEME_COLOR,
  ThemeStore,
  type ThemeSetting,
} from "./theme";

describe("resolveTheme", () => {
  it("follows the system only for the system setting", () => {
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("nextThemeSetting", () => {
  it("cycles System → Light → Dark → System", () => {
    const seen: ThemeSetting[] = ["system"];
    for (let i = 0; i < 3; i += 1) seen.push(nextThemeSetting(seen.at(-1) as ThemeSetting));
    expect(seen).toEqual(["system", "light", "dark", "system"]);
  });
});

describe("isThemeSetting", () => {
  it("accepts only the three settings", () => {
    expect(isThemeSetting("dark")).toBe(true);
    expect(isThemeSetting("blue")).toBe(false);
    expect(isThemeSetting(undefined)).toBe(false);
  });
});

/** A media query list whose match the test can flip. */
function fakeMedia(matches: boolean) {
  const listeners: (() => void)[] = [];
  const media = {
    matches,
    addEventListener: (_type: string, listener: () => void) => listeners.push(listener),
  };
  return {
    media: media as unknown as MediaQueryList,
    flip(value: boolean) {
      media.matches = value;
      for (const listener of listeners) listener();
    },
  };
}

function fakeRoot() {
  const meta = {
    content: "",
    setAttribute(_name: string, value: string) {
      meta.content = value;
    },
  };
  const root = {
    dataset: {} as Record<string, string>,
    ownerDocument: { querySelector: () => meta },
  };
  return { root: root as unknown as HTMLElement, meta };
}

describe("ThemeStore", () => {
  it("writes the resolved theme and the browser color", () => {
    const { media } = fakeMedia(true);
    const { root, meta } = fakeRoot();
    const store = new ThemeStore({ root, matchMedia: () => media });
    store.set("system");
    expect(root.dataset.theme).toBe("dark");
    expect(meta.content).toBe(THEME_COLOR.dark);
    store.set("light");
    expect(root.dataset.theme).toBe("light");
    expect(meta.content).toBe(THEME_COLOR.light);
  });

  it("follows a system change only while the setting is system", () => {
    const system = fakeMedia(false);
    const { root } = fakeRoot();
    const store = new ThemeStore({ root, matchMedia: () => system.media });
    store.set("system");
    system.flip(true);
    expect(root.dataset.theme).toBe("dark");
    store.set("light");
    system.flip(false);
    system.flip(true);
    expect(root.dataset.theme).toBe("light");
  });

  it("notifies subscribers of a new setting", () => {
    const { root } = fakeRoot();
    const store = new ThemeStore({ root, matchMedia: () => fakeMedia(false).media });
    let calls = 0;
    const unsubscribe = store.subscribe(() => (calls += 1));
    store.set("dark");
    expect(store.getSetting()).toBe("dark");
    unsubscribe();
    store.set("light");
    expect(calls).toBe(1);
  });
});
