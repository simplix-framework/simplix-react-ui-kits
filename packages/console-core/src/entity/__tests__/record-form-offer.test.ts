import { describe, expect, it, vi } from "vitest";

import { initialFieldValue, validateField } from "../record-form-rules";
import { writeOffer } from "../record-form-types";

describe("writeOffer", () => {
  it("writes a value the form already knows at once", () => {
    const write = vi.fn();
    writeOffer({ label: "Use my address", value: "203.0.113.9" }, write);
    expect(write).toHaveBeenCalledWith("203.0.113.9");
  });

  it("writes the answer of a lookup, at once or once it answers", async () => {
    const write = vi.fn();
    writeOffer({ label: "Find", value: () => "04524" }, write);
    writeOffer({ label: "Find", value: () => Promise.resolve("04525") }, write);
    await vi.waitFor(() => expect(write).toHaveBeenCalledTimes(2));
    expect(write.mock.calls.map(([value]) => value)).toEqual(["04524", "04525"]);
  });

  it("writes nothing for a lookup the reader left", async () => {
    const write = vi.fn();
    writeOffer({ label: "Find", value: () => Promise.resolve(undefined) }, write);
    await Promise.resolve();
    await Promise.resolve();
    expect(write).not.toHaveBeenCalled();
  });
});

describe("a phone field", () => {
  const field = { kind: "phone" as const, key: "mobile", label: "Mobile", defaultCountry: "KR" };

  it("starts from its declared number, or from none", () => {
    expect(initialFieldValue({ ...field, value: "+821012345678" })).toBe("+821012345678");
    expect(initialFieldValue(field) ?? "").toBe("");
  });

  it("is missing only when it is required and holds no number", () => {
    expect(validateField({ ...field, required: true }, "")).toBe("required");
    expect(validateField({ ...field, required: true }, "+821012345678")).toBeNull();
    expect(validateField(field, "")).toBeNull();
  });
});
