// Lesson text rendering: markdown-it for Markdown, Shiki for Python code blocks.
// Only the Python grammar is bundled; the JavaScript regex engine avoids WASM. Shiki's css-variables
// theme writes var(--shiki-token-*) colors, which src/theme.css maps to the --code-* tokens, so code
// follows the light / dark theme without highlighting it twice.
import MarkdownIt from "markdown-it";
import { createCssVariablesTheme, createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import python from "shiki/langs/python.mjs";

const tokenTheme = createCssVariablesTheme({ name: "py-trainr", variablePrefix: "--shiki-" });

const highlighter = createHighlighterCoreSync({
  themes: [tokenTheme],
  langs: [python],
  engine: createJavaScriptRegexEngine(),
});

/** Highlighted, read-only Python as HTML. */
export function highlightPython(code: string): string {
  return highlighter.codeToHtml(code.replace(/\n+$/, ""), { lang: "python", theme: "py-trainr" });
}

const md = new MarkdownIt({
  html: false, // lesson text never contains raw HTML
  linkify: false,
  typographer: false,
  highlight: (code, lang) =>
    lang === "" || lang === "python" || lang === "py" ? highlightPython(code) : "",
});

export function renderMarkdown(text: string): string {
  return md.render(text);
}
