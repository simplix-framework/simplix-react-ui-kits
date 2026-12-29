import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { PACKAGES } from "../installed-framework";

/**
 * The framework draws a badge on one line at a fixed height, so one longer than its box ran out of it on a phone. It does
 * not break where it fits: the rule only caps the width, frees the height and lets the words go on, and the least height
 * is the one of a single line.
 */
const css = readFileSync(join(PACKAGES, "console-core/src/styles/designs/classic.css"), "utf8");
const rule = (attribute: string) => new RegExp(`\\[${attribute}\\]\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";

describe("words longer than the box they stand in", () => {
  it("go on over more lines in a badge of a record's field, and in no list's cell", () => {
    const badge = rule("data-p-console-record-badges");
    for (const declared of ["max-w-full", "!h-auto", "min-h-5.5", "!whitespace-normal", "wrap-anywhere"]) {
      expect(badge).toContain(`in-[[data-slot=field-detail-value]]:[&_[data-slot=status-badge]]:${declared}`);
    }
    for (const word of badge.replace("@apply", "").replace(";", "").trim().split(/\s+/)) expect(word).toMatch(/^in-\[\[data-slot=field-detail-value\]\]:/);
  });
});
