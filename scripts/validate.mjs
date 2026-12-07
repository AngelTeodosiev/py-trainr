// Content validation.
// Phase 1: every JSON file under content/ must parse.
// Phase 2 adds JSON Schema validation against content/schema/*.schema.json.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../content/", import.meta.url));

function listJsonFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return listJsonFiles(path);
    return name.endsWith(".json") ? [path] : [];
  });
}

const files = listJsonFiles(root);
let failed = 0;
for (const file of files) {
  try {
    JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    failed++;
    console.error(`Invalid JSON: ${relative(root, file)}: ${error.message}`);
  }
}

console.log(`Checked ${files.length} content file(s). Schema validation arrives in Phase 2.`);
process.exit(failed > 0 ? 1 : 0);
