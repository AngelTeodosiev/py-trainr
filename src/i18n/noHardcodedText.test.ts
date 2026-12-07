// No user-facing text may be hard-coded in src/: it belongs in content/i18n/<lang>/ui.json.
// This test parses every .tsx file with the TypeScript compiler and fails on
// - JSX text that contains a letter (icons such as "▶" or "✓" are fine);
// - a string with a letter as a JSX child expression ({"Hello"});
// - a string with a letter in a user-facing attribute (aria-label, title, placeholder, alt, label);
// - a string with a letter passed to window.confirm / alert / prompt.
// Code shown to the learner comes from content, never from string literals in src/.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("..", import.meta.url));
const USER_FACING_ATTRIBUTES = new Set([
  "aria-label",
  "aria-description",
  "aria-placeholder",
  "aria-roledescription",
  "title",
  "placeholder",
  "alt",
  "label",
]);
const DIALOGS = new Set(["confirm", "alert", "prompt"]);
const LETTER = /\p{L}/u;

function isText(node: ts.Node): node is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral {
  return ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);
}

/** Template literals count too: `Hello ${name}` has text around the placeholder. */
function hasLetters(node: ts.Node): boolean {
  if (isText(node)) return LETTER.test(node.text);
  if (ts.isTemplateExpression(node)) {
    return [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].some((part) =>
      LETTER.test(part),
    );
  }
  return false;
}

export function findHardcodedText(source: string, fileName = "file.tsx"): string[] {
  const file = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const found: string[] = [];
  const report = (node: ts.Node, what: string) => {
    const { line } = file.getLineAndCharacterOfPosition(node.getStart(file));
    found.push(`${fileName}:${line + 1}: ${what}: ${JSON.stringify(node.getText(file).trim())}`);
  };

  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && LETTER.test(node.text)) {
      report(node, "JSX text");
    } else if (
      ts.isJsxExpression(node) &&
      node.expression &&
      !ts.isJsxAttribute(node.parent) &&
      hasLetters(node.expression)
    ) {
      report(node, "string as JSX child");
    } else if (ts.isJsxAttribute(node) && USER_FACING_ATTRIBUTES.has(node.name.getText(file))) {
      const value = node.initializer;
      const expression = value && ts.isJsxExpression(value) ? value.expression : value;
      if (expression && hasLetters(expression)) report(node, "user-facing attribute");
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const name = ts.isPropertyAccessExpression(callee)
        ? callee.name.text
        : ts.isIdentifier(callee)
          ? callee.text
          : "";
      const first = node.arguments[0];
      if (DIALOGS.has(name) && first && hasLetters(first)) report(node, "dialog text");
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

function listTsx(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listTsx(path);
    return entry.name.endsWith(".tsx") ? [path] : [];
  });
}

describe("no hard-coded user-facing text in src/", () => {
  it("finds none in the app", () => {
    const files = listTsx(SRC);
    expect(files.length).toBeGreaterThan(5);
    const found = files.flatMap((path) =>
      findHardcodedText(readFileSync(path, "utf8"), relative(SRC, path).replaceAll("\\", "/")),
    );
    expect(found, "Move these texts to content/i18n/<lang>/ui.json").toEqual([]);
  });

  it("catches each kind of hard-coded text", () => {
    const source = `
      export const A = () => <p>Hello</p>;
      export const B = () => <p>{"Hello"}</p>;
      export const C = () => <p>{\`Hi \${name}\`}</p>;
      export const D = () => <button aria-label="Close">✕</button>;
      export const E = () => <img alt={"A cat"} />;
      export const F = () => window.confirm("Sure?");
    `;
    expect(findHardcodedText(source)).toHaveLength(6);
  });

  it("allows icons, translated text and non-text attributes", () => {
    const source = `
      export const A = () => <button aria-label={t("nav.closeMenu")}>✕ {t("editor.run")} →</button>;
      export const B = () => <div className="message primary" data-testid="hint" lang="fr" />;
      export const C = () => window.confirm(t("editor.resetConfirm"));
    `;
    expect(findHardcodedText(source)).toEqual([]);
  });
});
