import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ConsoleAreaSwitch } from "../area-switch";

let root: Root;
let host: HTMLElement;
beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});
beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("ConsoleAreaSwitch by the keyboard", () => {
  it("moves along the strip with the arrows, Home and End, and opens an area by a press alone", () => {
    const onSelect = vi.fn();
    const areas = ["home", "visits", "people", "policy"].map((key) => ({ key, label: key }));
    act(() => root.render(createElement(UIProvider, { children: createElement(ConsoleAreaSwitch, { areas, current: "home", onSelect }) })));
    const tabs = [...host.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const press = (key: string) => act(() => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
    tabs[0].focus();
    for (const [key, at] of [["ArrowRight", 1], ["ArrowRight", 2], ["ArrowRight", 3], ["ArrowRight", 0], ["ArrowLeft", 3], ["Home", 0], ["End", 3]] as const) {
      press(key);
      expect(document.activeElement).toBe(tabs[at]);
    }
    expect(onSelect).not.toHaveBeenCalled();
    act(() => (document.activeElement as HTMLButtonElement).click());
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("policy");
  });
});
