import { describe, expect, it } from "vitest";

import { storedRecord } from "../record-contract-values";

describe("storedRecord", () => {
  it("hands a record back as an update takes it: a labelled constant as the constant", () => {
    expect(storedRecord({ orgId: "a", orgType: { value: "TEAM", label: "Team" }, isActive: true, tags: ["x"], manager: { id: "m", name: "Kim" } })).toEqual({
      orgId: "a",
      orgType: "TEAM",
      isActive: true,
      tags: ["x"],
      manager: { id: "m", name: "Kim" },
    });
  });

  it("reads a labelled constant that names its enum the same way", () => {
    expect(storedRecord({ orgType: { type: "OrgType", value: "TEAM", label: "Team" } })).toEqual({ orgType: "TEAM" });
  });

  it("leaves an object that only happens to hold a value and a label among other things", () => {
    const option = { value: "a", label: "A", description: "first" };
    expect(storedRecord({ option })).toEqual({ option });
  });

  it("is an empty record for none", () => {
    expect(storedRecord(undefined)).toEqual({});
  });
});
