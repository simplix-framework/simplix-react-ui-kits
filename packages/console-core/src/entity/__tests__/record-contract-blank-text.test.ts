import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { isBlankChoice, isBlankOptionalText, useRecordContract, type ContractField } from "../record-contract";

describe("isBlankOptionalText", () => {
  it("is true for an optional text left empty or blank", () => {
    expect(isBlankOptionalText({ kind: "text" }, "")).toBe(true);
    expect(isBlankOptionalText({ kind: "text", required: false }, "   ")).toBe(true);
    expect(isBlankOptionalText({ kind: "longText" }, "")).toBe(true);
    expect(isBlankOptionalText({ kind: "phone" }, "")).toBe(true);
    expect(isBlankOptionalText({ kind: "phone", required: true }, "")).toBe(false);
    expect(isBlankOptionalText({ kind: "phone" }, "+821012345678")).toBe(false);
  });

  it("is false for a text with a value, a required text and every other kind", () => {
    expect(isBlankOptionalText({ kind: "text" }, "pri_1")).toBe(false);
    expect(isBlankOptionalText({ kind: "text", required: true }, "")).toBe(false);
    expect(isBlankOptionalText({ kind: "number" }, "")).toBe(false);
    expect(isBlankOptionalText({ kind: "text" }, null)).toBe(false);
    expect(isBlankOptionalText({ kind: "text" }, undefined)).toBe(false);
  });
});

describe("isBlankChoice", () => {
  it("is true for a choice, a day, a time or a reference whose control holds no value", () => {
    expect(isBlankChoice({ kind: "enum" }, "")).toBe(true);
    expect(isBlankChoice({ kind: "date" }, "")).toBe(true);
    expect(isBlankChoice({ kind: "instant" }, "")).toBe(true);
    expect(isBlankChoice({ kind: "time" }, "")).toBe(true);
    expect(isBlankChoice({ kind: "reference" }, "")).toBe(true);
  });

  it("is false for one with a value, for nothing at all and for the kinds that are written as text", () => {
    expect(isBlankChoice({ kind: "enum" }, "MALE")).toBe(false);
    expect(isBlankChoice({ kind: "date" }, "2026-11-27")).toBe(false);
    expect(isBlankChoice({ kind: "reference" }, null)).toBe(false);
    expect(isBlankChoice({ kind: "enum" }, undefined)).toBe(false);
    expect(isBlankChoice({ kind: "text" }, "")).toBe(false);
    expect(isBlankChoice({ kind: "number" }, "")).toBe(false);
  });
});

const fields: ContractField[] = [
  { name: "paddlePriceId", kind: "text" },
  { name: "planCode", kind: "text", required: true },
  { name: "tossProductCode", kind: "text" },
  { name: "monthlyCredits", kind: "number" },
];

/** The request the form's values make, as JSON, so the blank optional texts show as null. */
function Probe({ values }: { readonly values: Readonly<Record<string, unknown>> }) {
  const contract = useRecordContract("plan");
  return createElement("pre", null, JSON.stringify(contract.request(fields, values)));
}

function requestFor(values: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const html = renderToStaticMarkup(createElement(UIProvider, { children: createElement(Probe, { values }) }));
  return JSON.parse((/<pre>([\s\S]*)<\/pre>/.exec(html)?.[1] ?? "{}").replace(/&quot;/g, '"'));
}

describe("the request a form's values make", () => {
  it("carries null for an optional text left blank and the value for one that has it", () => {
    expect(requestFor({ paddlePriceId: "pri_1", planCode: "pro", tossProductCode: "", monthlyCredits: 5 })).toEqual({
      paddlePriceId: "pri_1",
      planCode: "pro",
      tossProductCode: null,
      monthlyCredits: 5,
    });
  });

  it("leaves a required text and a non-text field as they are", () => {
    expect(requestFor({ planCode: "", monthlyCredits: 0, paddlePriceId: "  " })).toEqual({ planCode: "", monthlyCredits: 0, paddlePriceId: null });
  });

  it("carries null for a choice, a day and a reference left empty, and the value for one that was made", () => {
    const person: ContractField[] = [
      { name: "gender", kind: "enum", enumName: "Gender", options: ["MALE", "FEMALE"] },
      { name: "birthDate", kind: "date" },
      { name: "positionId", kind: "reference" },
      { name: "hireDate", kind: "date" },
    ];
    const html = renderToStaticMarkup(createElement(UIProvider, { children: createElement(PersonProbe, { fields: person, values: { gender: "", birthDate: "", positionId: "", hireDate: "2026-11-02" } }) }));
    expect(JSON.parse((/<pre>([\s\S]*)<\/pre>/.exec(html)?.[1] ?? "{}").replace(/&quot;/g, '"'))).toEqual({ gender: null, birthDate: null, positionId: null, hireDate: "2026-11-02" });
  });
});

/** The request another set of fields makes of its values. */
function PersonProbe({ fields: own, values }: { readonly fields: readonly ContractField[]; readonly values: Readonly<Record<string, unknown>> }) {
  const contract = useRecordContract("person");
  return createElement("pre", null, JSON.stringify(contract.request(own, values)));
}
