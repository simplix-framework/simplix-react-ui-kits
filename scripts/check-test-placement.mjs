#!/usr/bin/env node
// check-test-placement.mjs <folder...>: refuses a test file under a package's `src` that stands
// outside a `__tests__` folder. A package publishes its `src` without those folders, so a test
// beside a part would be published with it. `--test` proves the rule on a misplaced and a placed path.
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";

const TEST_FILE = /\.test\.[cm]?[jt]sx?$/;

/** The paths that name a test file under a `src` folder and outside a `__tests__` folder. */
export function misplaced(paths) {
  return paths.filter((path) => {
    const parts = path.split("/");
    return TEST_FILE.test(path) && parts.includes("src") && !parts.slice(parts.lastIndexOf("src")).includes("__tests__");
  });
}

const SKIPPED = new Set(["node_modules", "dist"]);

/** Every file under a folder, as a path from it, dependency and build folders left unread. */
function filesUnder(root, folder = root) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return SKIPPED.has(entry.name) ? [] : filesUnder(root, path);
    return entry.isFile() ? [relative(root, path).split("\\").join("/")] : [];
  });
}

const args = process.argv.slice(2);
if (args.includes("--test")) {
  const cases = ["console-core/src/entity/record.test.tsx", "console-core/src/entity/__tests__/record.test.tsx", "console-core/src/entity/record.tsx", "console-core/tests/core/regions.test.ts"];
  const found = misplaced(cases);
  if (found.length !== 1 || found[0] !== cases[0]) {
    console.error(`✖ test placement: the rule found ${JSON.stringify(found)} among its own cases`);
    process.exit(1);
  }
  console.log("✔ test placement: the rule finds a misplaced test and leaves a placed one");
} else {
  if (args.length === 0) {
    console.error("usage: check-test-placement.mjs [--test] <folder...>");
    process.exit(2);
  }
  const found = args.flatMap((root) => misplaced(filesUnder(root)).map((path) => join(root, path)));
  for (const path of found) console.error(`✖ ${path}: a test under src stands in the __tests__ folder of its segment`);
  if (found.length > 0) process.exit(1);
  console.log("✔ test placement: every test under src stands in a __tests__ folder");
}
