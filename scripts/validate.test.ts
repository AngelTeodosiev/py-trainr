// The validator must accept the real content and reject broken content, so CI fails on it.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const script = fileURLToPath(new URL("./validate.mjs", import.meta.url));
const content = fileURLToPath(new URL("../content/", import.meta.url));
const temps: string[] = [];

function copyContent(): string {
  const dir = mkdtempSync(join(tmpdir(), "py-trainr-content-"));
  temps.push(dir);
  cpSync(content, dir, { recursive: true });
  return dir;
}

function validate(dir?: string) {
  const result = spawnSync(process.execPath, dir ? [script, dir] : [script], { encoding: "utf8" });
  return { code: result.status, output: result.stdout + result.stderr };
}

function edit(dir: string, file: string, change: (json: Record<string, unknown>) => void) {
  const path = join(dir, file);
  const json = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
  change(json);
  writeFileSync(path, JSON.stringify(json));
}

afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("npm run validate", () => {
  it("accepts the course content", () => {
    expect(validate().code).toBe(0);
  });

  it("rejects a lesson that breaks the schema", () => {
    const dir = copyContent();
    edit(dir, "lessons/01-first-steps/01-hello.json", (lesson) => {
      delete lesson.solution;
    });
    const { code, output } = validate(dir);
    expect(code).toBe(1);
    expect(output).toContain("01-hello.json");
    expect(output).toContain("solution");
  });

  it("rejects a lesson text with the wrong number of hints", () => {
    const dir = copyContent();
    edit(dir, "i18n/bg/lessons/01-first-steps/01-hello.json", (text) => {
      text.hints = ["only one"];
    });
    expect(validate(dir).code).toBe(1);
  });

  it("rejects expectedType without an array", () => {
    const dir = copyContent();
    edit(dir, "fixtures/tuple-min-max.json", (lesson) => {
      const check = lesson.check as { cases: { expected: unknown }[] };
      (check.cases[0] as { expected: unknown }).expected = 5;
    });
    expect(validate(dir).code).toBe(1);
  });

  it("rejects an id that does not match the path and a missing course lesson", () => {
    const dir = copyContent();
    edit(dir, "lessons/01-first-steps/02-print-many.json", (lesson) => {
      lesson.id = "01-first-steps/99-other";
    });
    const { code, output } = validate(dir);
    expect(code).toBe(1);
    expect(output).toContain("must match the path");
    expect(output).toContain('lesson "01-first-steps/02-print-many" has no file');
  });

  it("rejects a lesson without English text, but only warns without French", () => {
    const noFr = copyContent();
    rmSync(join(noFr, "i18n/fr/lessons/01-first-steps/01-hello.json"));
    const fr = validate(noFr);
    expect(fr.code).toBe(0);
    expect(fr.output).toContain(
      'Warning: course.json: lesson "01-first-steps/01-hello" has no "fr" text',
    );

    const noEn = copyContent();
    rmSync(join(noEn, "i18n/en/lessons/01-first-steps/01-hello.json"));
    const en = validate(noEn);
    expect(en.code).toBe(1);
    expect(en.output).toContain('lesson "01-first-steps/01-hello" has no "en" text');
  });

  it("rejects a ui.json key missing in bg, but only warns when fr misses one", () => {
    const noBg = copyContent();
    edit(noBg, "i18n/bg/ui.json", (ui) => {
      delete (ui.editor as Record<string, unknown>).run;
    });
    const bg = validate(noBg);
    expect(bg.code).toBe(1);
    expect(bg.output).toContain('i18n/bg/ui.json: missing key "editor.run"');

    const noFr = copyContent();
    edit(noFr, "i18n/fr/ui.json", (ui) => {
      delete (ui.editor as Record<string, unknown>).run;
    });
    const fr = validate(noFr);
    expect(fr.code).toBe(0);
    expect(fr.output).toContain('Warning: i18n/fr/ui.json: missing key "editor.run"');
  });

  it("rejects a ui.json key that English does not have", () => {
    const dir = copyContent();
    edit(dir, "i18n/fr/ui.json", (ui) => {
      ui.extra = "Pas en anglais";
    });
    expect(validate(dir).output).toContain('i18n/fr/ui.json: key "extra" is not in en');
  });

  it("rejects a module without an English title and a title for an unknown module", () => {
    const dir = copyContent();
    edit(dir, "i18n/en/modules.json", (titles) => {
      delete titles["02-variables"];
      titles["99-unknown"] = "Unknown";
    });
    const { code, output } = validate(dir);
    expect(code).toBe(1);
    expect(output).toContain('i18n/en/modules.json: no title for module "02-variables"');
    expect(output).toContain('"99-unknown" is not a module in course.json');
  });

  it("rejects a normal space before a colon in French", () => {
    const dir = copyContent();
    edit(dir, "i18n/fr/ui.json", (ui) => {
      (ui.home as Record<string, unknown>).continue = "Continuer : {{title}}";
    });
    const { code, output } = validate(dir);
    expect(code).toBe(1);
    expect(output).toContain("i18n/fr/ui.json: home.continue: use a non-breaking space");
  });

  it("rejects invalid JSON", () => {
    const dir = copyContent();
    writeFileSync(join(dir, "course.json"), "{ not json");
    expect(validate(dir).code).toBe(1);
  });
});
