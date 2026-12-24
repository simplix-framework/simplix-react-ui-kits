import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ConsoleCommandPalette } from "../command-palette";
import en from "../locales/chrome/en.json";
import ja from "../locales/chrome/ja.json";
import ko from "../locales/chrome/ko.json";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => undefined;
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  document.body.innerHTML = "";
});

async function foot(locale: string): Promise<string> {
  const words = "console-shell-ui/chrome";
  const adapter = new I18nextAdapter({ defaultLocale: locale, fallbackLocale: locale, resources: { en: { [words]: en }, ja: { [words]: ja }, ko: { [words]: ko } } });
  await adapter.initialize();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root?.render(createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: createElement(ConsoleCommandPalette, { open: true, onOpenChange: () => undefined, commands: [] }) }) })));
  return document.querySelector('[data-slot="console-palette-foot"]')?.textContent ?? "";
}

describe("the hint of the initial consonants", () => {
  it("says on a Korean screen that they find the menus", async () => {
    expect(await foot("ko")).toContain("메뉴는 초성으로도 찾습니다");
  });

  it.each([["en", "Move"], ["ja", ja.palette.move]])("is left out on a screen in %s", async (locale, move) => {
    const said = await foot(locale);
    expect(said).toContain(move);
    expect(said).not.toMatch(/consonant|初声|초성/);
  });
});
