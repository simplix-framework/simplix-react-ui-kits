import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ConsoleMenuSlot } from "../menu-tree-fold";

let root: Root | undefined;
let host: HTMLElement | undefined;
beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.restoreAllMocks();
});

/** The held element: a box of the given border-box width with the given side margins. */
function held(width: number, margin: string) {
  return createElement("div", {
    "data-width": String(width),
    style: { marginLeft: margin, marginRight: margin },
  });
}

/** The widths the slot pins while it moves from the first child to the second. */
function pinnedWidths(margin: string): string[] {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const width = Number(this.dataset.width ?? 0);
    return { width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
  });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root!.render(createElement(ConsoleMenuSlot, { children: held(240, margin) })));
  const slot = host.firstElementChild as HTMLElement;
  const set: string[] = [];
  const style = slot.style;
  const descriptor = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "width");
  Object.defineProperty(style, "width", {
    configurable: true,
    get: () => descriptor?.get?.call(style),
    set: (value: string) => {
      if (value) set.push(value);
      descriptor?.set?.call(style, value);
    },
  });
  act(() => root!.render(createElement(ConsoleMenuSlot, { children: held(64, margin) })));
  return set;
}

describe("ConsoleMenuSlot", () => {
  it("moves between the border boxes of a column with no margin", () => {
    expect(pinnedWidths("0px")).toEqual(["240px", "64px"]);
  });

  it("moves between the margin boxes of a column inset from the window", () => {
    expect(pinnedWidths("6px")).toEqual(["252px", "76px"]);
  });
});
