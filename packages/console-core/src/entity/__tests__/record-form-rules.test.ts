import { describe, expect, it } from "vitest";
import type { EntitySearch } from "@simplix-react/ui";

import { emptyRow, fieldShown, formFieldErrors, initialFieldValue, isRangeOutOfOrder, movedRow, numberRefusal, offeredSuggestions, partRefusals, refusesRange, requiredProgress, sectionFieldsDrawn, validateField } from "../record-form-rules";
import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";
import type { RecordFormField } from "../record-form-types";

const base = { key: "k", label: "L", required: true } as const;
const search: EntitySearch = { options: [], loading: false, hasMore: false, onSearch: () => {} };

describe("validateField per kind", () => {
  const cases: readonly [RecordFormField, unknown, unknown][] = [
    [{ ...base, kind: "text" }, "  ", "a"],
    [{ ...base, kind: "number" }, null, 0],
    [{ ...base, kind: "multi", options: [] }, [], ["a"]],
    [{ ...base, kind: "datetime", zone: "Asia/Seoul" }, "", "2026-01-01T00:00:00+09:00"],
    [{ ...base, kind: "time" }, null, "09:30"],
    [{ ...base, kind: "month" }, "", "2026-03"],
    [{ ...base, kind: "range", granularity: "date" }, { from: "2026-01-01" }, { from: "2026-01-01", to: "2026-01-02" }],
    [{ ...base, kind: "check" }, null, false],
    [{ ...base, kind: "reference", search }, "", "id-1"],
    [{ ...base, kind: "referenceMulti", search }, [], ["id-1"]],
    [{ ...base, kind: "signature", role: "R" }, null, { name: "n", at: "2026-01-01T00:00:00Z" }],
    [{ ...base, kind: "checkPair", editable: "verified", sideLabels: ["a", "b"] }, { performed: true, verified: null }, { performed: null, verified: false }],
    [{ ...base, kind: "verdict", labels: ["g", "b", "n"] }, { value: null }, { value: "GOOD" }],
    [{ ...base, kind: "choiceWithDetail", options: [], otherValue: "OTHER" }, { choice: null }, { choice: "A" }],
    [{ ...base, kind: "repeat", columns: [], initialRows: 0 }, [], [{}]],
  ];
  for (const [field, empty, filled] of cases) {
    it(`${field.kind}: empty is refused, filled passes`, () => {
      expect(validateField(field, empty)).not.toBeNull();
      expect(validateField(field, filled)).toBeNull();
      expect(validateField({ ...field, required: false } as RecordFormField, empty)).toBeNull();
    });
  }

  it("switch is never missing", () => {
    expect(validateField({ ...base, kind: "switch" }, false)).toBeNull();
  });

  it("range out of order is refused even when optional", () => {
    const field: RecordFormField = { ...base, required: false, kind: "range", granularity: "datetime" };
    expect(validateField(field, { from: "2026-01-02T00:00:00Z", to: "2026-01-01T00:00:00Z" })).toBe("rangeOrder");
    expect(validateField(field, { from: "2026-01-01T00:00:00Z", to: "2026-01-01T00:00:00Z" })).toBe("rangeOrder");
    expect(isRangeOutOfOrder({ from: "2026-01-01" })).toBe(false);
  });

  it("verdict not applicable needs a reason", () => {
    const field: RecordFormField = { ...base, required: false, kind: "verdict", labels: ["g", "b", "n"] };
    expect(validateField(field, { value: "NOT_APPLICABLE", note: " " })).toBe("noteRequired");
    expect(validateField(field, { value: "NOT_APPLICABLE", note: "closed" })).toBeNull();
  });

  it("the other choice needs a detail", () => {
    const field: RecordFormField = { ...base, required: false, kind: "choiceWithDetail", options: [], otherValue: "OTHER" };
    expect(validateField(field, { choice: "OTHER" })).toBe("detailRequired");
    expect(validateField(field, { choice: "OTHER", detail: "x" })).toBeNull();
  });

  it("checkPair with no editable side is never missing", () => {
    expect(validateField({ ...base, kind: "checkPair", editable: "none", sideLabels: ["a", "b"] }, { performed: null, verified: null })).toBeNull();
  });

  it("attachment needs every requested evidence kind held", () => {
    const field: RecordFormField = { ...base, kind: "attachment", evidenceKinds: ["photo", "plan"] };
    const photo = { id: "1", kind: "photo", label: "p", provenance: "", evidenceKind: "photo" } as const;
    expect(validateField(field, [photo])).toBe("evidenceMissing");
    expect(validateField(field, [photo, { ...photo, id: "2", evidenceKind: "plan", state: "failed" }])).toBe("evidenceMissing");
    expect(validateField(field, [photo, { ...photo, id: "2", evidenceKind: "plan" }])).toBeNull();
    expect(validateField({ ...field, evidenceKinds: [] }, [])).toBe("required");
  });

  it("repeat refuses a row with an empty required sub-field", () => {
    const field: RecordFormField = { ...base, required: false, kind: "repeat", initialRows: 2, columns: [{ key: "a", label: "A", kind: "text", required: true }] };
    expect(validateField(field, [{ a: "x" }, { a: "" }])).toBe("rowIncomplete");
    expect(validateField(field, [{ a: "x" }])).toBeNull();
  });
});

describe("initial values", () => {
  it("repeat asks a row only for the cells the row draws", () => {
    const field: RecordFormField = {
      ...base,
      required: false,
      kind: "repeat",
      initialRows: 0,
      columns: [
        { key: "role", label: "Role", kind: "select", required: true, options: [{ value: "HOST", label: "Host" }, { value: "NAMED", label: "Named" }] },
        { key: "approver", label: "Approver", kind: "text", required: true, shownWhen: { field: "role", is: ["NAMED"] } },
      ],
    };
    // The approver is drawn on the named row alone, so the host row is complete without one.
    expect(validateField(field, [{ role: "HOST", approver: "" }])).toBeNull();
    expect(validateField(field, [{ role: "NAMED", approver: "" }])).toBe("rowIncomplete");
    expect(validateField(field, [{ role: "NAMED", approver: "u-1" }])).toBeNull();
  });

  it("repeat starts with initialRows empty rows", () => {
    const columns: RecordFormField[] = [{ key: "a", label: "A", kind: "check" }];
    expect(initialFieldValue({ ...base, kind: "repeat", columns, initialRows: 2 })).toEqual([{ a: null }, { a: null }]);
    expect(emptyRow(columns)).toEqual({ a: null });
  });

  it("formFieldErrors keys refused fields in drawing order", () => {
    const sections = [{ key: "s", fields: [{ ...base, key: "b", kind: "text" } as RecordFormField, { ...base, key: "a", kind: "check" } as RecordFormField] }];
    expect(Object.keys(formFieldErrors(sections, { b: "", a: null }))).toEqual(["b", "a"]);
  });
});

describe("fieldShown", () => {
  const reason = { key: "reason", label: "적용 제외 사유", kind: "text" as const, required: true, shownWhen: { field: "decision", is: ["허가 제외"] } };
  const sections = [{ key: "s", title: "", fields: [{ key: "decision", label: "판정", kind: "text" as const, required: true }, reason] }];
  it("asks for a field only while the field it names holds one of its values", () => {
    expect(fieldShown(reason, { decision: "허가 필요" })).toBe(false);
    expect(fieldShown(reason, { decision: "허가 제외" })).toBe(true);
    expect(formFieldErrors(sections, { decision: "허가 필요" })).toEqual({});
    expect(Object.keys(formFieldErrors(sections, { decision: "허가 제외" }))).toEqual(["reason"]);
    expect(requiredProgress(sections, { decision: "허가 필요" })).toEqual({ total: 1, filled: 1 });
  });
});

describe("a multilingual text", () => {
  const field = { key: "name", label: "Name", kind: "i18nText", required: true } as RecordFormField;

  it("is filled once any language carries words, and empty while none does", () => {
    expect(validateField(field, {})).toBe("required");
    expect(validateField(field, { en: "  ", ko: "" })).toBe("required");
    expect(validateField(field, { en: "", ko: "직위" })).toBeNull();
    expect(initialFieldValue(field)).toEqual({});
  });
});

describe("movedRow", () => {
  it("moves a row a place up or down and leaves the others in order", () => {
    expect(movedRow(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(movedRow(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
  });

  it("leaves the rows as they are for a move past either end, or of a row that is not there", () => {
    expect(movedRow(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(movedRow(["a", "b"], 1, 1)).toEqual(["a", "b"]);
    expect(movedRow(["a", "b"], 5, -1)).toEqual(["a", "b"]);
  });

  it("answers new rows, never the ones it was given", () => {
    const rows = ["a", "b"];
    expect(movedRow(rows, 0, 1)).not.toBe(rows);
    expect(rows).toEqual(["a", "b"]);
  });
});

describe("offeredSuggestions", () => {
  it("offers each value once, in the order given, without the blank ones", () => {
    expect(offeredSuggestions(["Safety", " Hygiene ", "", "Safety", "  "])).toEqual(["Safety", "Hygiene"]);
    expect(offeredSuggestions(undefined)).toEqual([]);
  });
});

describe("a part the screen draws itself", () => {
  const part = { key: "exam", kind: "part" as const, label: "Exam", render: () => null };

  it("opens on the value it is given, and on nothing where it is given none", () => {
    expect(initialFieldValue({ ...part, value: [{ id: "q1" }] })).toEqual([{ id: "q1" }]);
    expect(initialFieldValue(part)).toBeNull();
  });

  it("is asked for only where it is required, and only that it holds something", () => {
    expect(validateField(part, null)).toBeNull();
    expect(validateField({ ...part, required: true }, null)).toBe("required");
    expect(validateField({ ...part, required: true }, [])).toBe("required");
    expect(validateField({ ...part, required: true }, [{ id: "q1" }])).toBeNull();
    expect(validateField({ ...part, required: true }, { rows: [] })).toBeNull();
  });
});

describe("partRefusals", () => {
  const paths = { exam: "whole", "exam.sections[0].name": "name", "exam[2]": "row", examination: "other", "passMode": "mode" };

  it("keeps the messages about the part and about what is inside it, by the path the server named", () => {
    expect(partRefusals("exam", paths)).toEqual({ exam: "whole", "exam.sections[0].name": "name", "exam[2]": "row" });
  });

  it("leaves a field whose key only begins with the part's key, and answers nothing where nothing was refused", () => {
    expect(partRefusals("exam", { examination: "other" })).toEqual({});
    expect(partRefusals("exam", undefined)).toEqual({});
  });
});

describe("a field shown on several conditions, or on a switch", () => {
  it("is drawn only while every condition holds", () => {
    const field = { shownWhen: [{ field: "enabled", is: [true] }, { field: "mode", is: ["SCORE"] }] };
    expect(fieldShown(field, { enabled: true, mode: "SCORE" })).toBe(true);
    expect(fieldShown(field, { enabled: false, mode: "SCORE" })).toBe(false);
    expect(fieldShown(field, { enabled: true, mode: "PRACTICE" })).toBe(false);
  });

  it("reads a switch by its own value, never by the word for it", () => {
    expect(fieldShown({ shownWhen: { field: "enabled", is: [true] } }, { enabled: true })).toBe(true);
    expect(fieldShown({ shownWhen: { field: "enabled", is: [true] } }, { enabled: "true" })).toBe(false);
    expect(fieldShown({ shownWhen: { field: "enabled", is: [false] } }, { enabled: false })).toBe(true);
    expect(fieldShown({ shownWhen: { field: "enabled", is: [true] } }, {})).toBe(false);
  });

  it("is drawn while the field it names holds a value, or while it holds none", () => {
    const held = { shownWhen: { field: "attempts", filled: true } };
    expect(fieldShown(held, { attempts: 3 })).toBe(true);
    expect(fieldShown(held, { attempts: 0 })).toBe(true);
    expect(fieldShown(held, { attempts: null })).toBe(false);
    expect(fieldShown(held, { attempts: " " })).toBe(false);
    expect(fieldShown(held, {})).toBe(false);
    expect(fieldShown({ shownWhen: { field: "attempts", filled: false } }, { attempts: null })).toBe(true);
    expect(fieldShown({ shownWhen: [{ field: "mode", is: ["SCORE"] }, { field: "attempts", filled: true }] }, { mode: "SCORE", attempts: null })).toBe(false);
  });

  it("is drawn on no condition at all", () => {
    expect(fieldShown({ shownWhen: [] }, {})).toBe(true);
  });
});

describe("sectionFieldsDrawn", () => {
  const text = (key: string, shownWhen?: RecordFormField["shownWhen"]): RecordFormField => ({ key, label: key, kind: "text", ...(shownWhen ? { shownWhen } : {}) });
  const fields = [text("country"), text("postal"), text("region"), text("line", { field: "country", filled: true })];
  const keys = (section: Parameters<typeof sectionFieldsDrawn>[0], values: Record<string, unknown>) => sectionFieldsDrawn(section, values).map((field) => field.key);

  it("draws the fields as declared where the section declares no order", () => {
    expect(keys({ fields }, { country: "KR" })).toEqual(["country", "postal", "region", "line"]);
  });

  it("draws the fields in the order the section answers for the values", () => {
    const order = (values: Readonly<Record<string, unknown>>) => (values.country === "US" ? ["country", "line", "region", "postal"] : ["country", "postal", "region", "line"]);
    expect(keys({ fields, order }, { country: "US" })).toEqual(["country", "line", "region", "postal"]);
    expect(keys({ fields, order }, { country: "KR" })).toEqual(["country", "postal", "region", "line"]);
  });

  it("keeps a field the order leaves out after the named ones, and passes over a key the section does not hold", () => {
    expect(keys({ fields, order: () => ["region", "elsewhere", "country"] }, { country: "KR" })).toEqual(["region", "country", "postal", "line"]);
  });

  it("draws no field the values hide, whatever the order names", () => {
    expect(keys({ fields, order: () => ["line", "country"] }, { country: "" })).toEqual(["country", "postal", "region"]);
  });
});

describe("a number field's bounds", () => {
  const amount = (extra: Partial<Extract<RecordFormField, { kind: "number" }>> = {}): RecordFormField => ({ kind: "number", key: "n", label: "N", ...extra });
  const units = amount({ units: { key: "unit", value: "DAY", options: [{ value: "DAY", label: "days", min: 1, max: 1095 }, { value: "MONTH", label: "months", min: 1, max: 36 }] } });

  it("refuses by default with both bounds or one, and not without a bound or when it asks for clamp", () => {
    expect(refusesRange(amount({ min: 1, max: 500 }), {})).toBe(true);
    expect(refusesRange(amount({ min: 1 }), {})).toBe(true);
    expect(refusesRange(amount({ max: 500 }), {})).toBe(true);
    expect(refusesRange(amount({ min: 1, max: 500, outOfRange: "refuse" }), {})).toBe(true);
    expect(refusesRange(amount(), {})).toBe(false);
    expect(refusesRange(amount({ min: 1, max: 500, outOfRange: "clamp" }), {})).toBe(false);
    expect(refusesRange({ kind: "text", key: "t", label: "T" }, {})).toBe(false);
  });

  it("is outside below the minimum and above the maximum, and inside on a bound", () => {
    const field = amount({ min: 1, max: 500 });
    expect(numberRefusal(field, 0, {})).toBe("outOfRange");
    expect(numberRefusal(field, 501, {})).toBe("outOfRange");
    expect(numberRefusal(field, 1, {})).toBeNull();
    expect(numberRefusal(field, 500, {})).toBeNull();
    expect(numberRefusal(amount({ min: 10 }), 9, {})).toBe("outOfRange");
    expect(numberRefusal(amount({ min: 10 }), 9_999_999, {})).toBeNull();
    expect(numberRefusal(amount({ max: 99 }), 100, {})).toBe("outOfRange");
    expect(numberRefusal(amount({ max: 99 }), -5, {})).toBeNull();
  });

  it("leaves an empty box, a clamping box and a box the reader cannot change", () => {
    expect(numberRefusal(amount({ min: 1, max: 500 }), null, {})).toBeNull();
    expect(numberRefusal(amount({ min: 1, max: 500 }), Number.NaN, {})).toBeNull();
    expect(numberRefusal(amount({ min: 1, max: 500, outOfRange: "clamp" }), 501, {})).toBeNull();
    expect(numberRefusal(amount({ min: 1, max: 500, disabled: true }), 501, {})).toBeNull();
    expect(numberRefusal(amount({ min: 1, max: 500, disabled: "Locked by the plan" }), 501, {})).toBeNull();
  });

  it("judges by the bounds of the unit chosen beside it", () => {
    expect(numberRefusal(units, 40, { unit: "MONTH" })).toBe("outOfRange");
    expect(numberRefusal(units, 40, { unit: "DAY" })).toBeNull();
  });

  it("takes whole numbers alone, with no bound to name, unless it says that it takes decimals", () => {
    expect(numberRefusal(amount(), 1.5, {})).toBe("notWhole");
    expect(numberRefusal(amount({ min: 1 }), 30.5, {})).toBe("notWhole");
    expect(numberRefusal(amount({ min: 1 }), 0.5, {})).toBe("outOfRange");
    expect(numberRefusal(amount({ min: 1 }), 30, {})).toBeNull();
    expect(numberRefusal(amount({ decimals: true }), 1.5, {})).toBeNull();
    expect(numberRefusal(amount({ disabled: true }), 1.5, {})).toBeNull();
    expect(formFieldErrors([{ key: "s", fields: [amount()] }], { n: 2.5 })).toEqual({ n: "notWhole" });
  });

  it("reports the field in formFieldErrors, and a repeat row that holds one as incomplete", () => {
    const sections = [{ key: "s", fields: [amount({ min: 1, max: 500 })] }];
    expect(formFieldErrors(sections, { n: 501 })).toEqual({ n: "outOfRange" });
    expect(formFieldErrors(sections, { n: 500 })).toEqual({});
    const repeat: RecordFormField = { kind: "repeat", key: "rows", label: "Rows", initialRows: 0, columns: [amount({ key: "count", min: 1, max: 9 })] };
    expect(validateField(repeat, [{ count: 12 }])).toBe("rowIncomplete");
    expect(validateField(repeat, [{ count: 9 }])).toBeNull();
  });

  it.each([
    ["en", en],
    ["ko", ko],
    ["ja", ja],
  ] as const)("%s says each limit with its bounds, and with the unit where one is named", (_language, catalog) => {
    const errors: Readonly<Record<string, string>> = catalog.recordForm.errors;
    // English has a singular of its own, which the other two say with the one form they have.
    const more = "belowMin_other" in errors ? (["belowMin_other", "aboveMax_other"] as const) : (["belowMin", "aboveMax"] as const);
    for (const key of ["outOfRange", "outOfRangePlain"] as const) expect(errors[key]).toMatch(/\{\{min\}\}.*\{\{max\}\}/);
    for (const key of [more[0], "belowMinPlain"]) expect(errors[key]).toContain("{{min}}");
    for (const key of [more[1], "aboveMaxPlain"]) expect(errors[key]).toContain("{{max}}");
    for (const key of ["outOfRange", ...more]) expect(errors[key]).toContain("{{unit}}");
    for (const key of ["outOfRangePlain", "belowMinPlain", "aboveMaxPlain"] as const) expect(errors[key]).not.toContain("{{unit}}");
  });
});
