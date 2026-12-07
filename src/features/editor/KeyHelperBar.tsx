import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import type { EditorHandle } from "./CodeEditor";

interface HelperKey {
  /** Stable id, also used in the test id. */
  id: string;
  /** What the button shows. */
  label: string;
  /** What it inserts. */
  text: string;
  /** Where the cursor goes, counted from the start of the inserted text. */
  cursor: number;
}

const key = (id: string, label: string, text: string, cursor = text.length): HelperKey => ({
  id,
  label,
  text,
  cursor,
});

/**
 * Characters that are hard to reach on a phone keyboard (docs/ux.md §6). Pairs insert both
 * characters and put the cursor between them. Seven keys fit a 375 px screen at 44 px each.
 */
export const HELPER_KEYS: readonly HelperKey[] = [
  key("tab", "⇥", "    "),
  key("colon", ":", ":"),
  key("parens", "()", "()", 1),
  key("brackets", "[]", "[]", 1),
  key("quotes", '""', '""', 1),
  key("equals", "=", "="),
  key("underscore", "_", "_"),
];

/**
 * A row of keys above the on-screen keyboard. The buttons never take focus, so the editor
 * keeps the cursor and the keyboard stays open.
 */
export function KeyHelperBar({ editor }: { editor: RefObject<EditorHandle | null> }) {
  const { t } = useTranslation();
  return (
    <div className="key-helper" role="toolbar" aria-label={t("editor.keyHelperLabel")}>
      {HELPER_KEYS.map(({ id, label, text, cursor }) => (
        <button
          key={id}
          type="button"
          tabIndex={-1}
          aria-label={
            id === "tab" ? t("editor.insertIndent") : t("editor.insertChar", { char: label })
          }
          onPointerDown={(event) => event.preventDefault()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor.current?.insert(text, cursor)}
          data-testid={`key-${id}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
