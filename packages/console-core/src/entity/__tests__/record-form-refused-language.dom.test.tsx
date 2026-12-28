import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import features from "../locales/features/en.json";
import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * A server names the language it refused of a multilingual text (`nameI18n.ko`). The field draws one
 * language at a time, so it opens on the refused one: drawn under another language, the message told
 * the reader to change a text nothing was wrong with.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
});

const frame = () => act(async () => void (await new Promise((done) => requestAnimationFrame(() => done(1)))));

afterEach(async () => {
  await frame();
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

async function mount(onSubmit: RecordFormProps["onSubmit"], openAt?: string) {
  const adapter = new I18nextAdapter({
    defaultLocale: "en",
    fallbackLocale: "en",
    locales: [
      { code: "en", name: "English", englishName: "English" },
      { code: "ko", name: "한국어", englishName: "Korean" },
      { code: "ja", name: "日本語", englishName: "Japanese" },
    ],
    resources: { en: { "console-entity-ui/features": features as Record<string, unknown> } },
  });
  await adapter.initialize();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const value = { en: "Safety course", ko: "안전교육", ja: "安全教育" };
  await act(async () => {
    root?.render(createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: createElement(RecordForm, { title: "Course", submitLabel: "Save", sections: [{ key: "s", fields: [{ key: "nameI18n", kind: "i18nText", label: "Name", value, languageSelectorPlacement: "inset" }, { key: "code", kind: "text", label: "Code", value: "A1" }] }], onSubmit, openAt }) }) }));
  });
}

const name = () => host?.querySelector('[data-record-field="nameI18n"]') as HTMLElement;
const input = () => name().querySelector("input:not([type='hidden'])") as HTMLInputElement;
const refused = (errors: Record<string, string>) => () => Promise.reject(Object.assign(new Error("Validation failed"), { status: 400, errors: Object.entries(errors).map(([field, message]) => ({ field, message })) }));

async function submit() {
  await act(async () => (host?.querySelector('button[type="submit"]') as HTMLButtonElement).click());
  await act(async () => void (await Promise.resolve()));
  await frame();
}

function type(value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    set?.call(input(), value);
    input().dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("a form opened at a multilingual text", () => {
  it("puts the focus on the text, past the language it is typed in", async () => {
    await mount(undefined, "nameI18n");
    await frame();
    expect(name().querySelector("[role='combobox']")).not.toBeNull();
    expect(document.activeElement).toBe(input());
  });
});

describe("a multilingual text refused in one language", () => {
  it("opens on that language and says there what was refused", async () => {
    await mount(refused({ "nameI18n.ko": "Another course has this name" }));
    expect(input().value).toBe("Safety course");
    await submit();
    expect(input().value).toBe("안전교육");
    expect(name().textContent).toContain("Another course has this name");
    expect(name().textContent).not.toContain("Korean: Another course has this name");
  });

  it("keeps the language the reader writes in when the message goes, and names the language left", async () => {
    await mount(refused({ "nameI18n.ko": "Taken in Korean", "nameI18n.ja": "Taken in Japanese" }));
    await submit();
    expect(name().textContent).toContain("Taken in Korean");
    type("안전교육 2");
    expect(input().value).toBe("안전교육 2");
    // Another language is refused still: its message says which.
    expect(name().textContent).toContain("Japanese: Taken in Japanese");
  });
});
