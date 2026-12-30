import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ScreenTimeZone } from "../../datetime/screen-time-zone";
import en from "../../layout/locales/notice/en.json";
import ja from "../../layout/locales/notice/ja.json";
import ko from "../../layout/locales/notice/ko.json";
import { keptReadOf, KeptReadNotice, type KeptRead } from "../kept-read-notice";

/**
 * The line over an answer that could not be read again: as of when it stands, the way to ask again,
 * read out once however often the read fails.
 */

let root: Root;
let host: HTMLElement;

const adapter = new I18nextAdapter({
  defaultLocale: "ko",
  fallbackLocale: "ko",
  locales: [{ code: "ko", name: "한국어", englishName: "Korean" }],
  resources: { ko: { "console-layout-ui/notice": ko as Record<string, unknown> } },
});

beforeAll(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  await adapter.initialize();
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-30T03:00:00Z") });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

const draw = (read: KeptRead | undefined) =>
  act(() =>
    root.render(
      createElement(I18nProvider, {
        adapter,
        children: createElement(UIProvider, { children: createElement(ScreenTimeZone, { zone: "Asia/Seoul", children: createElement(KeptReadNotice, { read }) }) }),
      }),
    ),
  );

const region = () => host.querySelector<HTMLElement>('[role="status"]')!;
const button = () => host.querySelector<HTMLButtonElement>("button");
const at = (moment: string) => new Date(moment).getTime();

describe("the line over a kept answer", () => {
  it("names the time in the zone of the screen, and the day where it is another one", () => {
    draw({ at: at("2026-12-30T00:12:00Z") });
    expect(region().textContent).toBe("새로 불러오지 못했습니다. 09:12에 불러온 내용입니다.");
    draw({ at: at("2026-12-29T00:12:00Z") });
    expect(region().textContent).toMatch(/^새로 불러오지 못했습니다\. 2026\. 12\. 29\. .*9:12에 불러온 내용입니다\.$/);
    draw({});
    expect(region().textContent).toBe("새로 불러오지 못했습니다. 이전에 불러온 내용입니다.");
  });

  it("draws nothing while the last read answered, with the region that speaks already there", () => {
    draw(undefined);
    expect(host.textContent).toBe("");
    expect(region()).not.toBeNull();
    const before = region();
    draw({ at: at("2026-12-30T00:12:00Z") });
    expect(region()).toBe(before);
    draw(undefined);
    expect(host.textContent).toBe("");
  });

  it("shows the sentence once and speaks it once", () => {
    draw({ at: at("2026-12-30T00:12:00Z"), retry: () => undefined });
    expect(host.querySelector('[role="alert"]')).toBeNull();
    const shown = [...host.querySelectorAll('[aria-hidden="true"]')].filter((one) => one.textContent === region().textContent);
    expect(shown).toHaveLength(1);
  });

  it("says nothing anew and leaves the focus on the button when the retry fails again", async () => {
    let fail: () => void = () => undefined;
    const read: KeptRead = { at: at("2026-12-30T00:12:00Z"), retry: () => new Promise<void>((_, refuse) => (fail = () => refuse(new Error("no answer")))) };
    draw(read);
    const told = vi.fn();
    const watch = new MutationObserver(told);
    watch.observe(region(), { childList: true, characterData: true, subtree: true });
    button()!.focus();
    act(() => button()!.click());
    expect(button()!.getAttribute("aria-busy")).toBe("true");
    await act(async () => fail());
    // The query hands over a new object with the same moment.
    draw({ ...read });
    expect(button()!.getAttribute("aria-busy")).toBeNull();
    expect(document.activeElement).toBe(button());
    expect(watch.takeRecords()).toEqual([]);
    expect(told).not.toHaveBeenCalled();
    watch.disconnect();
  });

  it("takes the focus of the button that went with the line, and says that the read answered", () => {
    draw({ at: at("2026-12-30T00:12:00Z"), retry: () => undefined });
    button()!.focus();
    act(() => button()!.click());
    draw(undefined);
    expect(button()).toBeNull();
    expect(document.activeElement).toBe(region());
    expect(region().textContent).toBe("새로 불러왔습니다.");
    act(() => region().blur());
    expect(region().textContent).toBe("");
  });

  it("takes no focus where nobody pressed the button, or the reader has gone on", () => {
    const field = document.body.appendChild(document.createElement("input"));
    draw({ retry: () => undefined });
    draw(undefined);
    expect(document.activeElement).toBe(document.body);
    draw({ retry: () => undefined });
    act(() => button()!.click());
    field.focus();
    draw(undefined);
    expect(document.activeElement).toBe(field);
    expect(region().textContent).toBe("");
    field.remove();
  });

  it("is worded in every language the kit ships", () => {
    for (const words of [ko, en, ja]) {
      expect(words.kept.readAt).toContain("{{time}}");
      expect(words.kept.readEarlier).not.toContain("{{");
      expect(words.kept.refreshed.length).toBeGreaterThan(0);
    }
  });
});

describe("what a screen of several queries keeps", () => {
  const failed = (dataUpdatedAt: number, refetch: () => unknown = vi.fn()) => ({ data: [], isError: true, dataUpdatedAt, refetch });

  it("is nothing while each last read answered, or failed with nothing to keep", () => {
    expect(keptReadOf({ data: [], isError: false, dataUpdatedAt: 5 }, undefined)).toBeUndefined();
    expect(keptReadOf({ data: undefined, isError: true })).toBeUndefined();
  });

  it("is as old as the oldest answer drawn, and reads the failed ones again", async () => {
    const [first, second, sound] = [vi.fn(), vi.fn(), vi.fn()];
    const kept = keptReadOf(failed(20, first), failed(10, second), { data: [], isError: false, dataUpdatedAt: 1, refetch: sound });
    expect(kept?.at).toBe(10);
    await kept?.retry?.();
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
    expect(sound).not.toHaveBeenCalled();
  });

  it("names no moment where one of the answers has none", () => {
    expect(keptReadOf(failed(20), { data: [], isError: true })?.at).toBeUndefined();
  });
});
