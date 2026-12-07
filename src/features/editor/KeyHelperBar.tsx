import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import type { EditorHandle } from "./CodeEditor";

/** Characters that are hard to reach on a phone keyboard (docs/ux.md §6). */
export const HELPER_KEYS = ["Tab", ":", "(", ")", "[", "]", '"', "=", "_"] as const;

const INDENT = "    ";

/**
 * A row of keys above the on-screen keyboard. The buttons never take focus, so the editor
 * keeps the cursor and the keyboard stays open.
 */
export function KeyHelperBar({ editor }: { editor: RefObject<EditorHandle | null> }) {
  const { t } = useTranslation();
  return (
    <div className="key-helper" role="toolbar" aria-label={t("editor.keyHelperLabel")}>
      {HELPER_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          tabIndex={-1}
          aria-label={
            key === "Tab" ? t("editor.insertIndent") : t("editor.insertChar", { char: key })
          }
          onPointerDown={(event) => event.preventDefault()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor.current?.insert(key === "Tab" ? INDENT : key)}
          data-testid={`key-${key}`}
        >
          {key === "Tab" ? "⇥" : key}
        </button>
      ))}
    </div>
  );
}
