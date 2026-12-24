import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import en from "../locales/tiles/en.json";
import ja from "../locales/tiles/ja.json";
import ko from "../locales/tiles/ko.json";
import { UnreadableRecord } from "../unreadable-record";

/** The three answers with the sentences a reader sees: the noun takes a particle in Korean alone. */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

const answered = (status: number) => Object.assign(new Error("refused"), { status });

async function said(locale: string, record: string, error: unknown): Promise<string | null> {
  const adapter = new I18nextAdapter({ defaultLocale: locale, fallbackLocale: locale, resources: { en: { "console-layout-ui/tiles": en }, ja: { "console-layout-ui/tiles": ja }, ko: { "console-layout-ui/tiles": ko } } });
  await adapter.initialize();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root?.render(createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: createElement(UnreadableRecord, { record, error }) }) })));
  return host.textContent;
}

describe("the sentence of a record that did not come back", () => {
  it.each([
    ["en", "record", answered(403), "This record cannot be opened"],
    ["en", "record", answered(404), "This record was not found"],
    ["en", "record", new TypeError("offline"), "This record could not be read"],
    ["ja", "記録", answered(403), "この記録は開けません"],
    ["ja", "記録", answered(404), "この記録は見つかりません"],
    ["ja", "記録", new TypeError("offline"), "この記録を読めませんでした"],
    ["ko", "기록", answered(403), "이 기록을 열 수 없습니다"],
    ["ko", "카드", answered(404), "이 카드를 찾지 못했습니다"],
    ["ko", "기록", new TypeError("offline"), "이 기록을 읽지 못했습니다"],
  ])("%s, %s, %s", async (locale, record, error, sentence) => {
    const text = await said(locale, record, error);
    expect(text).toContain(sentence);
    if (locale !== "ko") expect(text).not.toMatch(/[가-힣]/);
  });
});
