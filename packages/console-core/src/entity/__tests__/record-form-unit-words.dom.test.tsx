import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";
import { previousValueOf } from "../record-form";
import { RecordFieldView } from "../record-form-fields";
import type { RecordFormField } from "../record-form-types";

/** The unit of a number beside its amounts, in the words a reader sees: English alone writes one of a thing by its singular. */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

async function drawn(locale: string, field: Partial<Extract<RecordFormField, { kind: "number" }>>, value: number | null, refused = false) {
  const adapter = new I18nextAdapter({ defaultLocale: locale, fallbackLocale: locale, resources: { en: { "console-entity-ui/features": en }, ja: { "console-entity-ui/features": ja }, ko: { "console-entity-ui/features": ko } } });
  await adapter.initialize();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const view = createElement(RecordFieldView, { field: { kind: "number", key: "limit", label: "Limit", ...field }, value, onChange: () => undefined, ...(refused ? { error: "outOfRange" as const } : {}) });
  await act(async () => root?.render(createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: view }) })));
  return { text: host.textContent, said: host.querySelector('[role="alert"]')?.textContent };
}

const times = (amount: number | null) => (amount === 1 ? "time" : "times");

describe("a number's unit", () => {
  it.each([
    ["en", { min: 1, unit: "times" }, "Enter 1 or more"],
    ["en", { min: 1, unit: times }, "Enter 1 or more"],
    ["en", { min: 2, unit: times }, "Enter 2 times or more"],
    ["en", { max: 1, unit: "times" }, "Enter 1 or less"],
    ["en", { min: 1, max: 1440, unit: "min" }, "Enter a value from 1 to 1440 min"],
    ["ko", { min: 1, unit: "회" }, "1회 이상으로 입력해 주세요"],
    ["ko", { max: 9, unit: "회" }, "9회 이하로 입력해 주세요"],
    ["ja", { min: 1, unit: "回" }, "1回以上で入力してください"],
  ])("is said with its limit in %s for %o", async (locale, field, sentence) => {
    expect((await drawn(locale, field, 0, true)).said).toBe(sentence);
  });

  it("follows the amount in the box where the field gives a word for each", async () => {
    expect((await drawn("en", { unit: times }, 1)).text).toMatch(/time$/);
    act(() => root?.unmount());
    host?.remove();
    expect((await drawn("en", { unit: times }, null)).text).toMatch(/times$/);
  });

  it("follows the amount the field held before", () => {
    const field: RecordFormField = { kind: "number", key: "limit", label: "Limit", unit: times };
    expect(previousValueOf(field, { limit: 1 })).toEqual({ amount: 1, unit: "time" });
    expect(previousValueOf(field, {})).toEqual({ amount: null, unit: "times" });
  });
});
