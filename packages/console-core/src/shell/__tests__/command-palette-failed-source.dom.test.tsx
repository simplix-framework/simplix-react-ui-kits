import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ConsoleCommandPalette, type ConsoleCommand } from "../command-palette";
import type { FederatedSearchSource } from "../federated-search";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => undefined;
});
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

const VISITORS: ConsoleCommand = { key: "visitors", group: "menu", label: "kim's visitors", run: () => undefined };

/** Opens the palette over two sources, the first of which fails until it is asked again, and types a name. */
async function search(commands: readonly ConsoleCommand[]) {
  const onOpenChange = vi.fn();
  const visitors = vi.fn<FederatedSearchSource["search"]>().mockRejectedValueOnce(new Error("503")).mockResolvedValue([{ id: "1" }]);
  const staff = vi.fn<FederatedSearchSource["search"]>().mockResolvedValue([]);
  const toResult = () => ({ id: "1", title: "Kim Minsu", href: "/visitors?id=1" });
  const records: FederatedSearchSource[] = [
    { key: "visitor", label: "Visitors", search: visitors, toResult },
    { key: "staff", label: "Staff", search: staff, toResult },
  ];
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(ConsoleCommandPalette, { open: true, onOpenChange, commands, records }) })));
  const field = document.querySelector("input") as HTMLInputElement;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(field, "kim");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => vi.advanceTimersByTimeAsync(300));
  return { visitors, staff, onOpenChange };
}

const list = () => document.querySelector("[cmdk-list]")?.textContent ?? "";
const failedRow = () => [...document.querySelectorAll('[role="option"]')].find((one) => one.textContent?.includes("palette.records.failed")) as HTMLElement;

describe("a record source that could not be searched", () => {
  it("is told, and nothing claims that no record matches", async () => {
    await search([VISITORS]);
    expect(list()).toContain("palette.records.failed");
    expect(list()).not.toContain("palette.records.none");
    expect(list()).not.toContain("palette.empty");
  });

  it("marks the rows as no answer yet until every source has answered or failed", async () => {
    const onOpenChange = vi.fn();
    let answer: (rows: unknown[]) => void = () => undefined;
    const records: FederatedSearchSource[] = [
      { key: "visitor", label: "Visitors", search: () => new Promise((resolve) => { answer = resolve as typeof answer; }), toResult: () => ({ id: "1", title: "Kim Minsu", href: "/visitors?id=1" }) },
    ];
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(ConsoleCommandPalette, { open: true, onOpenChange, commands: [VISITORS], records }) })));
    const busy = () => document.querySelector("[cmdk-list]")?.getAttribute("aria-busy");
    expect(busy()).toBeNull();
    const field = document.querySelector("input") as HTMLInputElement;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(field, "kim");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => vi.advanceTimersByTimeAsync(300));
    expect(busy()).toBe("true");
    await act(async () => {
      answer([{ id: "1" }]);
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(busy()).toBeNull();
  });

  it("is asked again by a press on its line, alone and with the palette left open", async () => {
    const { visitors, staff, onOpenChange } = await search([]);
    expect(failedRow().getAttribute("aria-disabled")).not.toBe("true");
    await act(async () => {
      failedRow().click();
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(visitors).toHaveBeenCalledTimes(2);
    expect(staff).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(list()).toContain("Kim Minsu");
    expect(list()).not.toContain("palette.records.failed");
  });
});

describe("Enter ahead of the answer", () => {
  it("opens no record of the text before, and the first record of the answer after it", async () => {
    const navigate = vi.fn();
    const records: FederatedSearchSource[] = [
      {
        key: "visitor",
        label: "Visitors",
        search: async (query) => [{ id: query }],
        toResult: (row) => ({ id: (row as { id: string }).id, title: (row as { id: string }).id, href: `/visitors?id=${(row as { id: string }).id}` }),
      },
    ];
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(ConsoleCommandPalette, { open: true, onOpenChange: () => undefined, commands: [], records, navigate }) })));
    const field = document.querySelector("input") as HTMLInputElement;
    const type = (text: string) =>
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(field, text);
        field.dispatchEvent(new Event("input", { bubbles: true }));
      });
    const enter = () => act(() => void field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    const pause = () => act(async () => void (await vi.advanceTimersByTimeAsync(300)));
    type("kim");
    await pause();
    expect(list()).toContain("kim");
    type("lee");
    enter();
    expect(navigate).not.toHaveBeenCalled();
    await pause();
    await pause();
    enter();
    expect(navigate).toHaveBeenCalledWith("/visitors?id=lee");
  });
});
