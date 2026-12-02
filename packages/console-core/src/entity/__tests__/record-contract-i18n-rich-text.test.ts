import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it, vi } from "vitest";

// The test provider offers no locales; the contract reads the offered languages from the edit-language hook.
vi.mock("@simplix-react/i18n/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@simplix-react/i18n/react")>()),
  useI18nEditLanguage: () => ({
    languages: [
      { code: "en", name: "English", nativeName: "English" },
      { code: "ko", name: "Korean", nativeName: "한국어" },
      { code: "ja", name: "Japanese", nativeName: "日本語" },
    ],
    selectedLanguage: "en",
    onLanguageChange: () => undefined,
  }),
}));

import { useRecordContract, type ContractField } from "../record-contract";
import type { RecordFormField } from "../record-form-types";
import { initialFieldValue, validateField } from "../record-form-rules";

const body: ContractField = { name: "contentI18n", kind: "i18nRichText", plainField: "content", tools: "advanced", required: true };

/** Runs `compute` inside the contract hook and returns its JSON result. */
function inContract<T>(compute: (contract: ReturnType<typeof useRecordContract>) => T): T {
  function Probe() {
    return createElement("pre", null, JSON.stringify(compute(useRecordContract("agreementDocument")) ?? null));
  }
  const html = renderToStaticMarkup(createElement(UIProvider, { children: createElement(Probe) }));
  return JSON.parse((/<pre>([\s\S]*)<\/pre>/.exec(html)?.[1] ?? "null").replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
}

describe("an i18nRichText contract field", () => {
  it("seeds a record with no map from its plain field into the fallback language", () => {
    const field = inContract((contract) => contract.formField(body, { content: "PLAIN" }));
    expect(field).toMatchObject({ kind: "i18nRichText", tools: "advanced", value: { en: "PLAIN" } });
  });

  it("writes the plain field from the fallback-first filled language", () => {
    const request = inContract((contract) => contract.request([body], { contentI18n: { ko: "K", en: "" } }));
    expect(request.content).toBe("K");
    expect(request.contentI18n).toEqual({ ko: "K" });
  });

  it("starts empty", () => {
    expect(initialFieldValue({ key: "b", label: "B", kind: "i18nRichText" } as RecordFormField)).toEqual({});
  });

  it("is filled when some language has a value", () => {
    const field = { key: "b", label: "B", kind: "i18nRichText", required: true } as RecordFormField;
    expect(validateField(field, {})).toBe("required");
    expect(validateField(field, { ja: "  " })).toBe("required");
    expect(validateField(field, { ja: "x" })).toBeNull();
  });

  it("draws the detail from the plain field with the field's tools", () => {
    const detail = inContract((contract) => contract.detailField(body, { content: "[]x", contentI18n: { ko: "k" } }));
    expect(detail.value).toEqual({ rich: "[]x", variant: "advanced" });
    const plain = inContract((contract) => contract.detailField({ name: "content", kind: "richText" }, { content: "x" }));
    expect(plain.value).toEqual({ rich: "x" });
    const tooled = inContract((contract) => contract.detailField({ name: "content", kind: "richText", tools: "standard" }, { content: "x" }));
    expect(tooled.value).toEqual({ rich: "x", variant: "standard" });
  });
});
