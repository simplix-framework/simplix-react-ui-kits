import { act, createElement } from "react";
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

const PAIRS = [
  { value: "x", label: "Helmet", note: "Already matched with Warehouse" },
  { value: "y", label: "Safety shoes" },
];

describe("the heading of the list", () => {
  it("is its first line, names the options as one group, and cannot be chosen", async () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(SiteSelect<string>, { label: "Warehouse", heading: "Warehouse", options: PAIRS, value: null, onValueChange: vi.fn() }) })));
    await act(async () => void document.querySelector('[role="combobox"]')?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    await act(async () => new Promise((done) => setTimeout(done, 30)));
    const heading = document.querySelector('[data-part="site-select-heading"]');
    expect(heading?.textContent).toBe("Warehouse");
    expect(heading?.closest('[role="group"]')?.getAttribute("aria-labelledby")).toBe(heading?.id);
    expect([...document.querySelectorAll('[role="option"]')]).toHaveLength(2);
    expect(document.activeElement?.getAttribute("role")).toBe("option");
  });
});

describe("the note of an option", () => {
  it("stands under the option's words and in what a screen reader says of it", async () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    const onValueChange = vi.fn();
    act(() => root?.render(createElement(UIProvider, { children: createElement(SiteSelect<string>, { label: "Pair", options: PAIRS, value: "x", onValueChange }) })));
    const trigger = document.querySelector<HTMLButtonElement>('[role="combobox"]');
    // The trigger holds the chosen words alone.
    expect(trigger?.textContent).toBe("Helmet");
    await act(async () => void trigger?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    await act(async () => new Promise((done) => setTimeout(done, 30)));
    const [noted, plain] = document.querySelectorAll('[role="option"]');
    expect(noted?.querySelector('[data-slot="site-select-option-note"]')?.textContent).toBe("Already matched with Warehouse");
    const named = document.getElementById(noted?.getAttribute("aria-labelledby") ?? "");
    expect(named?.textContent).toBe("Helmet Already matched with Warehouse");
    expect(plain?.querySelector('[data-slot="site-select-option-note"]')).toBeNull();
    expect(trigger?.textContent).toBe("Helmet");
  });
});
