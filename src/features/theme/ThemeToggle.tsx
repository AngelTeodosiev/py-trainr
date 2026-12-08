import { useTranslation } from "react-i18next";
import { nextThemeSetting, THEME_SETTINGS, type ThemeSetting } from "./theme";
import { chooseTheme, useThemeSetting } from "./themeStore";

// Text presentation (U+FE0E) so no platform draws them as color emoji.
const ICONS: Record<ThemeSetting, string> = { system: "◐", light: "☀︎", dark: "☾︎" };

/** Top-bar button: cycles System → Light → Dark. */
export function ThemeToggle() {
  const { t } = useTranslation();
  const setting = useThemeSetting();
  const next = nextThemeSetting(setting);
  const label = t("theme.toggle", {
    current: t(`theme.${setting}`),
    next: t(`theme.${next}`),
  });
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => void chooseTheme(next)}
      aria-label={label}
      title={label}
      data-testid="theme-toggle"
      data-theme-setting={setting}
    >
      <span aria-hidden="true">{ICONS[setting]}</span>
    </button>
  );
}

/** The same choice as radio buttons, on the settings page. */
export function ThemeChoice() {
  const { t } = useTranslation();
  const setting = useThemeSetting();
  return (
    <fieldset className="theme-choice">
      <legend className="sr-only">{t("theme.heading")}</legend>
      {THEME_SETTINGS.map((value) => (
        <label key={value}>
          <input
            type="radio"
            name="theme"
            value={value}
            checked={setting === value}
            onChange={() => void chooseTheme(value)}
            data-testid={`theme-${value}`}
          />
          <span aria-hidden="true">{ICONS[value]}</span> {t(`theme.${value}`)}
        </label>
      ))}
    </fieldset>
  );
}
