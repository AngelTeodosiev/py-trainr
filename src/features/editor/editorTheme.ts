// Editor colors from the theme tokens (src/theme.css). Every color is a CSS variable, so a theme
// switch restyles the editor without recreating it: the learner's text, cursor and undo stay.
import { defaultHighlightStyle, HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "codemirror";

/**
 * CodeMirror's default style, with each of its colors replaced by a token. Reusing its tag list keeps
 * the Lezer tags out of our imports; the colors it uses are stable and listed here once.
 */
const TOKEN_FOR_DEFAULT_COLOR: Record<string, string> = {
  "#708": "var(--code-keyword)", // keywords
  "#219": "var(--code-keyword)", // True, False, None
  "#164": "var(--code-number)", // numbers
  "#a11": "var(--code-string)", // strings
  "#e40": "var(--code-string)", // escapes inside strings
  "#00f": "var(--code-function)", // the name in def
  "#085": "var(--code-function)", // type names
  "#167": "var(--code-function)", // class names
  "#256": "var(--code-function)", // special names such as self
  "#30a": "var(--code-text)", // local variables
  "#00c": "var(--code-text)", // property definitions
  "#940": "var(--code-comment)", // comments
  "#f00": "var(--color-error)", // invalid code
};

export const tokenHighlightStyle = HighlightStyle.define(
  defaultHighlightStyle.specs.map((spec) =>
    typeof spec.color === "string"
      ? { ...spec, color: TOKEN_FOR_DEFAULT_COLOR[spec.color] ?? "var(--code-text)" }
      : spec,
  ),
);

const theme = EditorView.theme({
  "&": { color: "var(--code-text)", backgroundColor: "var(--color-surface)" },
  ".cm-content": { caretColor: "var(--code-text)" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--code-text)" },
  ".cm-gutters": {
    color: "var(--color-text-muted)",
    backgroundColor: "var(--color-surface-muted)",
    borderRight: "1px solid var(--color-divider)",
  },
  // Brand blue marks the current line: a thin bar plus a faint tint behind the text.
  ".cm-activeLine": {
    backgroundColor: "color-mix(in srgb, var(--brand-blue-500) 8%, transparent)",
    boxShadow: "inset 3px 0 0 var(--brand-blue-500)",
  },
  ".cm-activeLineGutter": {
    color: "var(--color-text)",
    backgroundColor: "color-mix(in srgb, var(--brand-blue-500) 16%, transparent)",
  },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
    { backgroundColor: "color-mix(in srgb, var(--brand-blue-500) 30%, transparent)" },
  "&.cm-focused .cm-matchingBracket": {
    backgroundColor: "color-mix(in srgb, var(--color-gold) 35%, transparent)",
    outline: "1px solid var(--color-border)",
  },
  "&.cm-focused .cm-nonmatchingBracket": { color: "var(--color-error)" },
  ".cm-searchMatch": { backgroundColor: "color-mix(in srgb, var(--color-gold) 30%, transparent)" },
  ".cm-tooltip, .cm-panels": {
    color: "var(--color-text)",
    backgroundColor: "var(--color-surface)",
    border: "1px solid var(--color-border)",
  },
  ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
    color: "var(--color-on-gold)",
    backgroundColor: "var(--color-gold)",
  },
  // The focus ring is drawn on the .code-editor wrapper (index.css), which clips its content.
  "&.cm-focused": { outline: "none" },
});

export const editorTheme = [theme, syntaxHighlighting(tokenHighlightStyle)];
