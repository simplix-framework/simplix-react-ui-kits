import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { PACKAGES } from "../installed-framework";

/**
 * The framework draws a badge and a chip on one line at a fixed height. Longer than the box they stand in, they ran out
 * of it on a phone with whatever stood at their end. Neither breaks where it fits: the rules only cap the width, free the
 * height and let the words go on, and the least height is the one of a single line.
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

  // The height is free, so the line decides it: the 20px a record's text stands on drew a badge of one line 26px high.
  it("leave a badge of one line at its 22px in a record's field", () => {
    const badge = rule("data-p-console-record-badges");
    const step = (utility: string) => Number(new RegExp(`\\[data-slot=status-badge\\]\\]:!?${utility}-([\\d.]+)(?=\\s|;)`).exec(badge)?.[1]) * 4;
    const border = 1;
    expect(step("leading") + 2 * step("py") + 2 * border).toBe(step("min-h"));
  });

  it("go on over more lines in a chip, whose remove control keeps its size", () => {
    const chip = rule("data-s-console-chip-field");
    for (const declared of ["!h-auto", "!min-h-5", "!max-w-full", "!shrink", "!whitespace-normal", "wrap-anywhere"]) {
      expect(chip).toContain(`[&_[data-part=field-multiselect-chip]]:${declared}`);
    }
    expect(chip).toContain("[&_[data-slot=field-multiselect-remove]]:shrink-0");
  });
});
