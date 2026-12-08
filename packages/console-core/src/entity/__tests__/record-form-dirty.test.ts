import { describe, expect, it } from "vitest";

import { changedFields, initialValues, valuesChanged } from "../record-form";

describe("valuesChanged", () => {
  const baseline = { name: "", enabled: true, tags: ["a"], title: { en: "Hello", ko: "" } };

  it("is false for the values the form started with, however they are rebuilt", () => {
    expect(valuesChanged(baseline, { name: "", enabled: true, tags: ["a"], title: { en: "Hello", ko: "" } })).toBe(false);
  });

  it("is true once any value differs, a text, a switch, a list or a per-language map", () => {
    expect(valuesChanged(baseline, { ...baseline, name: "Ada" })).toBe(true);
    expect(valuesChanged(baseline, { ...baseline, enabled: false })).toBe(true);
    expect(valuesChanged(baseline, { ...baseline, tags: ["a", "b"] })).toBe(true);
    expect(valuesChanged(baseline, { ...baseline, title: { en: "Hello", ko: "안녕" } })).toBe(true);
  });

  it("does not count a field the form did not start with", () => {
    expect(valuesChanged(baseline, { ...baseline, later: "typed" })).toBe(false);
  });
});

describe("changedFields", () => {
  const units = { key: "keepUnit", value: "MONTH", options: [{ value: "DAY", label: "days" }, { value: "MONTH", label: "months" }] };
  const sections = [
    {
      key: "s",
      fields: [
        { kind: "number", key: "keep", label: "Keep", value: 12, units },
        { kind: "radio", key: "template", label: "Template", value: "A", options: [{ value: "A", label: "A" }, { value: "B", label: "B" }], changeMark: false },
        { kind: "text", key: "name", label: "Name", value: "" },
      ],
    },
  ] as const;
  const baseline = initialValues(sections);

  it("names nothing for the values the form opened with", () => {
    expect(changedFields(sections, baseline, { ...baseline })).toEqual([]);
  });

  it("names a field whose unit alone changed, under the field's key", () => {
    expect(changedFields(sections, baseline, { ...baseline, keepUnit: "DAY" })).toEqual(["keep"]);
  });

  it("names an amount and its unit changed together once", () => {
    expect(changedFields(sections, baseline, { ...baseline, keep: 360, keepUnit: "DAY" })).toEqual(["keep"]);
  });

  it("never names a field marked changeMark: false", () => {
    expect(changedFields(sections, baseline, { ...baseline, template: "B" })).toEqual([]);
  });

  it("follows the declaration order", () => {
    expect(changedFields(sections, baseline, { ...baseline, name: "x", keep: 6 })).toEqual(["keep", "name"]);
  });
});
