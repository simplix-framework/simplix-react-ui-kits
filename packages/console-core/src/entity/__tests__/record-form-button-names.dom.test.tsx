import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider, type EntitySearch } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";
import { RecordForm, type RecordFormField } from "../record-form";

/** What a screen reader calls the buttons inside a field: a form holds many of them, so each names its field or its record. */

let root: Root;
let host: HTMLElement;
const adapters = new Map<string, I18nextAdapter>();
beforeAll(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  for (const [code, words] of [["en", en], ["ko", ko], ["ja", ja]] as const) {
    const adapter = new I18nextAdapter({
      defaultLocale: code,
      fallbackLocale: code,
      locales: [{ code, name: code, englishName: code }],
      resources: { [code]: { "console-entity-ui/features": words as Record<string, unknown> } },
    });
    await adapter.initialize();
    adapters.set(code, adapter);
  }
});
beforeEach(() => {
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const searchOf = (options: EntitySearch["options"]): EntitySearch => ({ options, loading: false, hasMore: false, onSearch: () => undefined });
const PEOPLE = searchOf([{ value: "u1", label: "Mira" }, { value: "u2", label: "Kim" }]);
const draw = (field: RecordFormField, language = "en") =>
  act(() => root.render(createElement(I18nProvider, { adapter: adapters.get(language)!, children: createElement(UIProvider, { children: createElement(RecordForm, { key: field.key, title: "Visit", submitLabel: "Save", sections: [{ key: "s", title: "S", fields: [field] }], onSubmit: () => undefined }) }) })));
const names = () => [...host.querySelectorAll("[data-record-field] button[aria-label]")].map((button) => button.getAttribute("aria-label"));

const TIME = (label: string): RecordFormField => ({ key: "at", kind: "time", label, value: "09:30", clearable: true });
const HOST = (label: string, search = PEOPLE): RecordFormField => ({ key: "host", kind: "reference", label, value: "u1", search, peek: true, peekKind: "userAccount" });

describe("the buttons inside a field", () => {
  it.each([
    ["en", "Start", "Clear Start", "Host", "View Host Mira"],
    ["ko", "시작 시각", "시작 시각 지우기", "호스트", "호스트 Mira 보기"],
    ["ja", "開始時刻", "開始時刻をクリア", "ホスト", "ホスト Miraを表示"],
  ])("are called by the field: %s", (language, time, clear, person, view) => {
    draw(TIME(time), language);
    expect(names()).toContain(clear);
    draw(HOST(person), language);
    expect(names()).toContain(view);
  });

  it("name the field alone while the name of the record is not read", () => {
    draw(HOST("Host", searchOf([])));
    expect(names()).toContain("View Host");
  });

  it("name the record they take out of several, which the field reads out as what it holds", () => {
    draw({ key: "escorts", kind: "referenceMulti", label: "Escorts", value: ["u1", "u2"], search: PEOPLE });
    expect(names()).toEqual(expect.arrayContaining(["Remove Mira", "Remove Kim"]));
    const read = host.querySelector('[role="combobox"]')?.getAttribute("aria-describedby") ?? "";
    expect(read.split(" ").map((id) => document.getElementById(id)?.textContent)).toEqual(["Mira", "Kim"]);
  });
});
