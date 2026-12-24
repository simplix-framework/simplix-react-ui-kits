import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const packagesDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/** Every Korean message catalog the kits ship: any `ko.json` under a package's `src`. */
function koreanCatalogs(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === "node_modules" || name === "dist") return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return koreanCatalogs(path);
    return name === "ko.json" ? [path] : [];
  });
}

/** Flattens a catalog into `dotted.key: text` pairs. */
function entries(node: unknown, prefix = ""): [string, string][] {
  if (typeof node === "string") return [[prefix, node]];
  if (node && typeof node === "object") {
    return Object.entries(node).flatMap(([key, value]) => entries(value, prefix ? `${prefix}.${key}` : key));
  }
  return [];
}

/**
 * Both forms of a Korean particle after a value the message is filled with: `{{name}}(으)로`,
 * `{{entity}}을(를)`. A reader sees the brackets; the sentence is written so that the particle
 * follows a word of its own.
 */
const BOTH_PARTICLE_FORMS = /\}\}\s?(\(으\)로|\(이\)|[을이은와]\([를가는과]\))/;

describe("the kits' Korean message catalogs", () => {
  const files = readdirSync(packagesDir)
    .map((name) => join(packagesDir, name, "src"))
    .filter((dir) => {
      try {
        return statSync(dir).isDirectory();
      } catch {
        return false;
      }
    })
    .flatMap(koreanCatalogs);

  it("are found, so the scan below cannot pass over nothing", () => {
    expect(files.length).toBeGreaterThanOrEqual(5);
  });

  it("write one particle after a filled value, never both forms in brackets", () => {
    const hits = files.flatMap((file) =>
      entries(JSON.parse(readFileSync(file, "utf-8")))
        .filter(([, text]) => BOTH_PARTICLE_FORMS.test(text))
        .map(([key]) => `${relative(packagesDir, file)} ${key}`),
    );
    expect(hits).toEqual([]);
  });
});
