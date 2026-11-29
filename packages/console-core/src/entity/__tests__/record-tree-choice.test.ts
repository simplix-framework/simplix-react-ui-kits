import { describe, expect, it } from "vitest";

import { initialFieldValue, validateField } from "../record-form-rules";
import { treeLabels, type RecordTreeChoice } from "../record-tree-choice";

const nodes: readonly RecordTreeChoice[] = [
  { value: "hq", label: "Head office", children: [{ value: "hr", label: "Human resources" }, { value: "it", label: "IT", children: [{ value: "ops", label: "Operations" }] }] },
  { value: "plant", label: "Plant" },
];

describe("treeLabels", () => {
  it("names the chosen nodes at any depth, in the order they were chosen", () => {
    expect(treeLabels(nodes, ["ops", "plant", "hq"])).toEqual(["Operations", "Plant", "Head office"]);
  });

  it("tells a value the tree does not hold as it is stored", () => {
    expect(treeLabels(nodes, ["gone"])).toEqual(["gone"]);
    expect(treeLabels([], ["hr"])).toEqual(["hr"]);
  });
});

describe("a treeMulti field", () => {
  const field = { kind: "treeMulti" as const, key: "orgIds", label: "Organizations", nodes };

  it("starts from its declared choices, or from none", () => {
    expect(initialFieldValue(field)).toEqual([]);
    expect(initialFieldValue({ ...field, value: ["hr"] })).toEqual(["hr"]);
  });

  it("is missing only when it is required and nothing is chosen", () => {
    expect(validateField({ ...field, required: true }, [])).toBe("required");
    expect(validateField({ ...field, required: true }, ["hr"])).toBeNull();
    expect(validateField(field, [])).toBeNull();
  });
});

describe("a tree field", () => {
  const field = { kind: "tree" as const, key: "parentId", label: "Parent", nodes, disabledValue: "hr" };

  it("starts from its declared choice, or from none", () => {
    expect(initialFieldValue({ ...field, value: "hq" })).toBe("hq");
    expect(initialFieldValue(field) ?? "").toBe("");
  });

  it("is missing only when it is required and nothing is chosen", () => {
    expect(validateField({ ...field, required: true }, "")).toBe("required");
    expect(validateField({ ...field, required: true }, "hq")).toBeNull();
    expect(validateField(field, "")).toBeNull();
  });
});
