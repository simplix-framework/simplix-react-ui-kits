import { describe, expect, it } from "vitest";

import { recordValueText } from "../record-contract-values";
import { validateField } from "../record-form-rules";
import type { RecordFormField } from "../record-form-types";
import { isPlace } from "../record-place";

describe("isPlace", () => {
  it("holds for coordinates, and not for zero and zero or for nothing", () => {
    expect(isPlace({ latitude: 35.8, longitude: 126.88 })).toBe(true);
    expect(isPlace({ latitude: 0, longitude: 126.88 })).toBe(true);
    expect(isPlace({ latitude: 0, longitude: 0 })).toBe(false);
    expect(isPlace(null)).toBe(false);
    expect(isPlace({ latitude: Number.NaN, longitude: 1 })).toBe(false);
  });
});

describe("a place field", () => {
  const field = { key: "location", kind: "place", label: "Location", required: true } as RecordFormField;

  it("asks for a place when it is required", () => {
    expect(validateField(field, null)).toBe("required");
    expect(validateField(field, { latitude: 0, longitude: 0 })).toBe("required");
    expect(validateField(field, { latitude: 35.8, longitude: 126.88 })).toBeNull();
  });

  it("takes no place where it is not required", () => {
    expect(validateField({ ...field, required: false } as RecordFormField, null)).toBeNull();
  });
});

describe("a place value as text", () => {
  it("reads as its coordinates, and as nothing for no place", () => {
    expect(recordValueText({ place: { latitude: 35.8, longitude: 126.88 } })).toBe("35.8, 126.88");
    expect(recordValueText({ place: { latitude: 0, longitude: 0 } })).toBe("");
  });
});
