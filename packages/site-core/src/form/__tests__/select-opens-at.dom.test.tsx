import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { SiteSelect } from "../select";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

const YEARS = Array.from({ length: 10 }, (_, at) => ({ value: String(2026 - at), label: String(2026 - at) }));

async function open(value: string | null, opensAt?: string) {
  const onValueChange = vi.fn();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(SiteSelect<string>, { label: "Year", placeholder: "Year", options: YEARS, value, onValueChange, opensAt }) })));
  const trigger = document.querySelector<HTMLButtonElement>('[role="combobox"]');
  await act(async () => void trigger?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
  await act(async () => new Promise((done) => setTimeout(done, 30)));
  return { onValueChange, trigger };
}
const focused = () => document.activeElement?.textContent;

describe("where the list of a SiteSelect opens", () => {
  it("is the option `opensAt` names while nothing is chosen, which chooses nothing", async () => {
    const { onValueChange, trigger } = await open(null, "2022");
    expect(focused()).toBe("2022");
    expect(document.querySelectorAll('[role="option"][data-state="checked"]')).toHaveLength(0);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger?.textContent).toBe("Year");
  });

  it("leaves the keyboard to the reader from there on", async () => {
    await open(null, "2022");
    const key = async (name: string) => {
      await act(async () => void document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true })));
      await act(async () => new Promise((done) => setTimeout(done, 5)));
    };
    await key("ArrowDown");
    expect(focused()).toBe("2021");
    await key("Home");
    expect(focused()).toBe("2026");
  });

  it("is the chosen option once there is one, and the first option where nothing is named", async () => {
    await open("2024", "2022");
    expect(focused()).toBe("2024");
    act(() => root?.unmount());
    host?.remove();
    await open(null);
    expect(focused()).toBe("2026");
  });
});

describe("a SiteSelect a screen closes itself (a phone's back)", () => {
  it("tells of its opening and closes where the screen says so", async () => {
    const heard: boolean[] = [];
    let close: () => void = () => {};
    function Screen() {
      const [listOpen, setListOpen] = useState(false);
      close = () => setListOpen(false);
      return createElement(SiteSelect<string>, { label: "Year", options: YEARS, value: null, onValueChange: () => {}, open: listOpen, onOpenChange: (next) => { heard.push(next); setListOpen(next); } });
    }
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(Screen) })));
    await act(async () => void document.querySelector('[role="combobox"]')?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(YEARS.length);
    await act(async () => close());
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(0);
    expect(heard).toEqual([true]);
  });
});

describe("the first pick of a SiteSelect", () => {
  it("is shown in the trigger that had the focus, which keeps it, and a value taken back shows the placeholder", async () => {
    let clear = () => {};
    function Field() {
      const [value, setValue] = useState<string | null>(null);
      clear = () => setValue(null);
      return createElement(SiteSelect<string>, { label: "Year", placeholder: "Year", options: YEARS, value, onValueChange: setValue });
    }
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(Field) })));
    const trigger = document.querySelector<HTMLButtonElement>('[role="combobox"]');
    trigger?.focus();
    const press = async (on: Element | null) => {
      await act(async () => void on?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
      await act(async () => new Promise((done) => setTimeout(done, 30)));
    };
    await press(trigger);
    await press(document.activeElement);
    expect(trigger?.textContent).toBe("2026");
    expect(document.activeElement).toBe(trigger);
    act(() => clear());
    expect(trigger?.textContent).toBe("Year");
  });
});
