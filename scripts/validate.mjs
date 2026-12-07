// Validates all course content. Run by `npm run validate` and in CI; any error fails the build.
//
// 1. Every JSON file under content/ parses.
// 2. Each file matches its JSON Schema (content/schema/*.schema.json), using Ajv.
// 3. Cross-file rules that a schema cannot express:
//    - a lesson's `id` matches its file path;
//    - every lesson in course.json exists and has text in the required language;
//    - every lesson file is in course.json (fixtures must not be);
//    - every lesson text belongs to an existing lesson.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";

/** Lesson texts must exist in these languages (Phase 2: Bulgarian only; Phase 3 adds en, fr). */
const REQUIRED_LANGS = ["bg"];

// Optional argument: another content folder (used by the validator's own test).
const root = process.argv[2] ?? fileURLToPath(new URL("../content/", import.meta.url));
const errors = [];
const rel = (file) => relative(root, file).split(sep).join("/");
const fail = (file, message) => errors.push(`${rel(file)}: ${message}`);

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
for (const name of ["course", "lesson", "lesson-text", "ui"]) {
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
  if (!lessons.has(id)) errors.push(`${path}: no lesson with id "${id}"`);
  texts.add(`${lang}:${id}`);
}

// Interface strings.
for (const path of parsed.keys()) {
  if (/^i18n\/[a-z]{2}\/ui\.json$/.test(path)) validate(path, "ui");
}

// Course.
if (!parsed.has("course.json")) {
  errors.push("course.json: missing");
} else if (validate("course.json", "course")) {
  const inCourse = new Set();
  for (const module of parsed.get("course.json").modules) {
    for (const id of module.lessons) {
      if (inCourse.has(id)) errors.push(`course.json: "${id}" is listed twice`);
      inCourse.add(id);
      if (!id.startsWith(`${module.id}/`)) {
        errors.push(`course.json: "${id}" is not in module "${module.id}"`);
      }
      if (!lessons.has(id)) errors.push(`course.json: lesson "${id}" has no file`);
      for (const lang of REQUIRED_LANGS) {
        if (!texts.has(`${lang}:${id}`)) {
          errors.push(`course.json: lesson "${id}" has no "${lang}" text`);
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
}

if (errors.length > 0) {
  console.error(`Content validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(
  `Content OK: ${parsed.size} JSON files, ${lessons.size} lessons and fixtures, ${texts.size} lesson texts.`,
);
