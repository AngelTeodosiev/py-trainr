// Lesson text rendering: markdown-it for Markdown, Shiki for Python code blocks.
// Only the Python grammar and two themes are bundled; the JavaScript regex engine avoids WASM.
import MarkdownIt from "markdown-it";
import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import python from "shiki/langs/python.mjs";
import githubDark from "shiki/themes/github-dark.mjs";
import githubLight from "shiki/themes/github-light.mjs";

const highlighter = createHighlighterCoreSync({
  themes: [githubLight, githubDark],
  langs: [python],
  engine: createJavaScriptRegexEngine(),
});

/** Highlighted, read-only Python as HTML. Dark colors are emitted as CSS variables for Phase 4. */
export function highlightPython(code: string): string {
  return highlighter.codeToHtml(code.replace(/\n+$/, ""), {
    lang: "python",
    themes: { light: "github-light", dark: "github-dark" },
    defaultColor: "light",
  });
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
