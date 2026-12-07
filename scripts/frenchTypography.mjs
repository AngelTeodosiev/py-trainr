// French typography, Quebec rules (OQLF), as written in docs/glossary.md:
// - a non-breaking space (U+00A0) before ":" and inside « »;
// - no space before ";", "?" and "!".
// Only prose is checked: inline code (`...`), fenced code blocks (```...```) and i18next
// placeholders ({{...}}) are left alone, because code and Python's output never change.

const NBSP = String.fromCharCode(0xa0);
/** Code and placeholders, kept as they are. */
const PROTECTED = /```[\s\S]*?```|`[^`\n]*`|\{\{[\s\S]*?\}\}/g;

/** Splits text into prose and protected parts, applies `change` to prose only. */
function mapProse(text, change) {
  let result = "";
  let last = 0;
  for (const match of text.matchAll(PROTECTED)) {
    result += change(text.slice(last, match.index)) + match[0];
    last = match.index + match[0].length;
  }
  return result + change(text.slice(last));
}

const RULES = [
  {
    message: 'use a non-breaking space (U+00A0) before ":"',
    // A normal space before ":", or no space at all after a word ("mot:").
    find: /( :|[\p{L}\p{N})»]:(?=\s|$))/u,
    fix: (prose) =>
      prose.replace(/ +:/g, `${NBSP}:`).replace(/([\p{L}\p{N})»]):(?=\s|$)/gu, `$1${NBSP}:`),
  },
  {
    message: 'no space before ";", "?" or "!"',
    find: /[ \u00a0\u202f][;?!]/,
    fix: (prose) => prose.replace(/[ \u00a0\u202f]+([;?!])/g, "$1"),
  },
  {
    message: "use non-breaking spaces inside « »",
    find: /«(?!\u00a0)|(?<!\u00a0)»/,
    fix: (prose) => prose.replace(/«[ \u202f]*/g, `«${NBSP}`).replace(/[ \u202f]*»/g, `${NBSP}»`),
  },
];

/** Messages for each rule this text breaks (in its prose). */
export function typographyIssues(text) {
  let prose = "";
  mapProse(text, (part) => {
    prose += `${part}\n`;
    return part;
  });
  return RULES.filter((rule) => rule.find.test(prose)).map((rule) => rule.message);
}

/** The text with every rule applied to its prose. */
export function fixTypography(text) {
  return RULES.reduce((current, rule) => mapProse(current, rule.fix), text);
}

/**
 * Every string in a French content file that should follow the rules, with its JSON path.
 * `example.code` in a lesson text is code and is skipped.
 */
export function frenchStrings(json, path = "") {
  if (typeof json === "string") return [[path, json]];
  if (typeof json !== "object" || json === null) return [];
  return Object.entries(json).flatMap(([key, value]) => {
    const child = path ? `${path}.${key}` : key;
    return child === "example.code" ? [] : frenchStrings(value, child);
  });
}
