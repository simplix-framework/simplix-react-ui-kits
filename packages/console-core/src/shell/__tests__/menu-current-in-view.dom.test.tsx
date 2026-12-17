import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { MenuCurrentInView } from "../menu-tree-fold";

let root: Root | undefined;
let host: HTMLElement | undefined;
let resized: (() => void) | undefined;
beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  resized = undefined;
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
});

/** A column body holding two rows, the second current, and the scrolls asked of each row. */
function body() {
  const scrolled: string[] = [];
  // jsdom draws no layout and has no scrollIntoView: the row records the scroll asked of it.
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value(this: HTMLElement) {
      scrolled.push(this.dataset.name ?? "");
    },
  });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const row = (name: string, current: boolean) => createElement("a", { key: name, "data-slot": "console-menu-row", "data-current": String(current), "data-name": name });
  act(() => root!.render(createElement("div", null, row("users", false), row("audit", true), createElement(MenuCurrentInView))));
  return { scrolled, rows: host.querySelectorAll<HTMLElement>("[data-slot=console-menu-row]") };
}

describe("MenuCurrentInView", () => {
  it("scrolls the current row into view when the body is drawn", () => {
    expect(body().scrolled).toEqual(["audit"]);
  });

  it("scrolls it again when the body's box changes size", () => {
    const { scrolled } = body();
    act(() => resized?.());
    expect(scrolled).toEqual(["audit", "audit"]);
  });

  it("scrolls the row that becomes current", async () => {
    const { scrolled, rows } = body();
    rows[1]!.dataset.current = "false";
    rows[0]!.dataset.current = "true";
    await act(async () => {});
    expect(scrolled.at(-1)).toBe("users");
  });
});
