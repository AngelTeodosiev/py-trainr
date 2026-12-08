// Validates all course content. Run by `npm run validate` and in CI; any error fails the build.
// Warnings (a missing optional translation) are printed but do not fail it.
//
// 1. Every JSON file under content/ parses.
// 2. Each file matches its JSON Schema (content/schema/*.schema.json), using Ajv.
// 3. Cross-file rules that a schema cannot express:
//    - a lesson's `id` matches its file path;
//    - every lesson in course.json exists and has text in every required language;
//    - every lesson file is in course.json (fixtures must not be);
//    - every lesson text belongs to an existing lesson;
//    - every course module has a title in every required language, and no title is for an unknown module;
//    - a lesson with `msg.*` assert messages has a Bulgarian text, and every text it has defines them;
//    - ui.json has the same keys in every required language; a key missing in an optional language warns;
//    - French texts follow the OQLF typography rules (scripts/frenchTypography.mjs).
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import { frenchStrings, typographyIssues } from "./frenchTypography.mjs";

/** A missing text, title or interface key in these languages fails the build. */
const REQUIRED_LANGS = ["bg", "en"];
/** A missing one in these languages is a warning: the app falls back to English. */
const OPTIONAL_LANGS = ["fr"];
const ALL_LANGS = [...REQUIRED_LANGS, ...OPTIONAL_LANGS];

// Optional argument: another content folder (used by the validator's own test).
const root = process.argv[2] ?? fileURLToPath(new URL("../content/", import.meta.url));
const errors = [];
const warnings = [];
const rel = (file) => relative(root, file).split(sep).join("/");
const fail = (file, message) => errors.push(`${rel(file)}: ${message}`);
/** Records a missing translation: an error in a required language, a warning in an optional one. */
const missing = (lang, message) =>
  (REQUIRED_LANGS.includes(lang) ? errors : warnings).push(message);

function listJson(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return listJson(path);
    return name.endsWith(".json") ? [path] : [];
  });
}

const parsed = new Map();
for (const file of listJson(root)) {
  try {
    parsed.set(rel(file), JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    fail(file, `invalid JSON: ${error.message}`);
  }
}

// Strict, except strictRequired: `oneOf: [{required: [...]}]` (output checks) names properties
// that are declared one level up, which is valid JSON Schema.
const ajv = new Ajv2020({
  allErrors: true,
  strict: true,
  strictRequired: false,
  allowUnionTypes: true,
});
const schemas = {};
for (const name of ["course", "lesson", "lesson-text", "ui", "modules"]) {
  const schema = parsed.get(`schema/${name}.schema.json`);
  if (!schema) {
    errors.push(`schema/${name}.schema.json: missing`);
    continue;
  }
  schemas[name] = ajv.compile(schema);
}

function validate(path, schemaName) {
  const check = schemas[schemaName];
  if (!check) return false;
  if (check(parsed.get(path))) return true;
  for (const error of check.errors ?? []) {
    errors.push(`${path}: ${error.instancePath || "/"} ${error.message}`);
  }
  return false;
}

// Lessons and fixtures: language-neutral part.
const lessons = new Map(); // id -> path
for (const path of parsed.keys()) {
  const lessonMatch = /^lessons\/(.+)\.json$/.exec(path);
  const fixtureMatch = /^fixtures\/([^/]+)\.json$/.exec(path);
  if (!lessonMatch && !fixtureMatch) continue;
  const expectedId = lessonMatch ? lessonMatch[1] : `fixtures/${fixtureMatch[1]}`;
  if (!validate(path, "lesson")) continue;
  const { id } = parsed.get(path);
  if (id !== expectedId) errors.push(`${path}: id "${id}" must match the path ("${expectedId}")`);
  lessons.set(id, path);
}

// Lesson texts.
const texts = new Set(); // "<lang>:<id>"
for (const path of parsed.keys()) {
  const match = /^i18n\/([a-z]{2})\/lessons\/(.+)\.json$/.exec(path);
  if (!match) continue;
  const [, lang, id] = match;
  validate(path, "lesson-text");
  if (!ALL_LANGS.includes(lang)) errors.push(`${path}: unknown language "${lang}"`);
  if (!lessons.has(id)) errors.push(`${path}: no lesson with id "${id}"`);
  texts.add(`${lang}:${id}`);
}

// Assert message keys of custom checks. Keys belong to one lesson: two lessons may reuse a name.
// Bulgarian (the source) is required; any other text that exists must be complete.
for (const [id, path] of lessons) {
  const test = parsed.get(path).check.test ?? "";
  const keys = new Set([...test.matchAll(/(["'])(msg\.[^"']*)\1/g)].map((match) => match[2]));
  if (keys.size === 0) continue;
  for (const lang of ALL_LANGS) {
    const textPath = `i18n/${lang}/lessons/${id}.json`;
    if (!texts.has(`${lang}:${id}`)) {
      if (lang === "bg") errors.push(`${textPath}: missing, needed for the assert messages`);
      continue;
    }
    const messages = parsed.get(textPath).assertMessages ?? {};
    for (const key of keys) {
      if (!Object.hasOwn(messages, key))
        errors.push(`${textPath}: no assertMessages entry for "${key}"`);
    }
  }
}

// Interface strings: same keys in every language as in English.
/** Dotted paths of every string leaf, e.g. "results.someFailed_one". */
function leafKeys(node, prefix = "") {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === "object" && value !== null
      ? leafKeys(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}
/** Plural suffixes differ between languages (fr has `_many`), so keys are compared without them. */
const pluralBase = (key) => key.replace(/_(zero|one|two|few|many|other)$/, "");

const uiKeys = new Map(); // lang -> Set of keys without plural suffix
for (const lang of ALL_LANGS) {
  const path = `i18n/${lang}/ui.json`;
  if (!parsed.has(path)) {
    missing(lang, `${path}: missing`);
    continue;
  }
  if (validate(path, "ui")) uiKeys.set(lang, new Set(leafKeys(parsed.get(path)).map(pluralBase)));
}
for (const path of parsed.keys()) {
  const match = /^i18n\/([a-z]{2})\/ui\.json$/.exec(path);
  if (match && !ALL_LANGS.includes(match[1]))
    errors.push(`${path}: unknown language "${match[1]}"`);
}
const reference = uiKeys.get("en");
if (reference) {
  for (const [lang, keys] of uiKeys) {
    if (lang === "en") continue;
    for (const key of reference) {
      if (!keys.has(key)) missing(lang, `i18n/${lang}/ui.json: missing key "${key}"`);
    }
    for (const key of keys) {
      if (!reference.has(key)) errors.push(`i18n/${lang}/ui.json: key "${key}" is not in en`);
    }
  }
}

// Course.
if (!parsed.has("course.json")) {
  errors.push("course.json: missing");
} else if (validate("course.json", "course")) {
  const modules = parsed.get("course.json").modules;
  const inCourse = new Set();
  for (const module of modules) {
    for (const id of module.lessons) {
      if (inCourse.has(id)) errors.push(`course.json: "${id}" is listed twice`);
      inCourse.add(id);
      if (!id.startsWith(`${module.id}/`)) {
        errors.push(`course.json: "${id}" is not in module "${module.id}"`);
      }
      if (!lessons.has(id)) errors.push(`course.json: lesson "${id}" has no file`);
      for (const lang of ALL_LANGS) {
        if (!texts.has(`${lang}:${id}`)) {
          missing(lang, `course.json: lesson "${id}" has no "${lang}" text`);
        }
      }
    }
  }
  for (const [id, path] of lessons) {
    const isFixture = id.startsWith("fixtures/");
    if (isFixture && inCourse.has(id))
      errors.push(`course.json: fixture "${id}" must not be listed`);
    if (!isFixture && !inCourse.has(id))
      errors.push(`${path}: lesson is not listed in course.json`);
  }

  // Module titles.
  const moduleIds = new Set(modules.map((module) => module.id));
  for (const lang of ALL_LANGS) {
    const path = `i18n/${lang}/modules.json`;
    if (!parsed.has(path)) {
      missing(lang, `${path}: missing`);
      continue;
    }
    if (!validate(path, "modules")) continue;
    const titles = parsed.get(path);
    for (const id of moduleIds) {
      if (!(id in titles)) missing(lang, `${path}: no title for module "${id}"`);
    }
    for (const id of Object.keys(titles)) {
      if (!moduleIds.has(id)) errors.push(`${path}: "${id}" is not a module in course.json`);
    }
  }
}

// French typography (OQLF, docs/glossary.md): NBSP before ":" and inside « », no space before ; ? !
for (const [path, json] of parsed) {
  if (!path.startsWith("i18n/fr/")) continue;
  for (const [field, text] of frenchStrings(json)) {
    for (const issue of typographyIssues(text)) errors.push(`${path}: ${field}: ${issue}`);
  }
}

for (const warning of warnings) console.warn(`Warning: ${warning}`);
if (errors.length > 0) {
  console.error(`Content validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(
  `Content OK: ${parsed.size} JSON files, ${lessons.size} lessons and fixtures, ${texts.size} lesson texts` +
    (warnings.length > 0 ? `, ${warnings.length} warning(s).` : "."),
);
