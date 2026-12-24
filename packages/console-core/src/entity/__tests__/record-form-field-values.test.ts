import { describe, expect, it } from "vitest";

import { parseTime } from "../record-form-field-values";

describe("parseTime", () => {
  it("reads the time the field wrote and the one a server answers it with, seconds included", () => {
    for (const text of ["18:05", "18:05:00", "18:05:00.000"]) expect(parseTime(text)).toEqual({ hours: 18, minutes: 5 });
  });

  it("holds no time for an empty value and for a text that is no time of day", () => {
    for (const text of [null, undefined, "", "18", "18:05:", "2026-12-25T18:05:00"]) expect(parseTime(text)).toBeNull();
  });
});
