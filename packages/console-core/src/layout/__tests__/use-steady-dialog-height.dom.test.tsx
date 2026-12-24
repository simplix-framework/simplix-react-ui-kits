import { act, createElement, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSteadyDialogHeight } from "../use-steady-dialog-height";

let root: Root;
let host: HTMLElement;
/** What the dialog's content would take, and how wide the dialog is. */
let natural: number;
let width: number;
let observers: (() => void)[];

const ROOT_FONT = 16;
const WINDOW = 800;

/** The height `min(max(Npx, Mrem), 100dvh - 2rem)` stands for in a window of {@link WINDOW}. */
function leastOf(dialog: HTMLElement): number {
  const kept = /max\((\d+)px, (\d+)rem\)/.exec(dialog.style.minHeight);
  return kept ? Math.min(Math.max(Number(kept[1]), Number(kept[2]) * ROOT_FONT), WINDOW - 2 * ROOT_FONT) : 0;
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  natural = 700;
  width = 640;
  observers = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private readonly told: () => void) {}
      observe() {
        observers.push(this.told);
      }
      disconnect() {
        observers = observers.filter((one) => one !== this.told);
      }
    },
  );
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(() => width);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return Math.max(Math.min(natural, WINDOW - 2 * ROOT_FONT), leastOf(this));
  });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function Record({ tabbed }: { readonly tabbed: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useSteadyDialogHeight(ref, tabbed);
  return createElement("div", { ref });
}

function draw(tabbed: boolean, role: string | undefined = "dialog") {
  act(() => root.render(createElement("div", { role, key: role }, createElement(Record, { tabbed }))));
  return host.firstElementChild as HTMLElement;
}

/** The size changes and the observers are told, as often as a size really changes by it. */
function resize(dialog: HTMLElement, next: { readonly natural?: number; readonly width?: number }): number {
  natural = next.natural ?? natural;
  width = next.width ?? width;
  let turns = 0;
  for (let before = -1; before !== dialog.offsetHeight && turns < 20; turns += 1) {
    before = dialog.offsetHeight;
    observers.forEach((told) => told());
  }
  return turns;
}

describe("the height of a dialog with tabs", () => {
  it("does not shrink when a shorter tab is opened", () => {
    const dialog = draw(true);
    expect(dialog.offsetHeight).toBe(700);
    expect(resize(dialog, { natural: 664 })).toBeLessThan(3);
    expect(dialog.offsetHeight).toBe(700);
  });

  it("grows for a taller tab, up to the window, and stays there", () => {
    const dialog = draw(true);
    expect(resize(dialog, { natural: 2000 })).toBeLessThan(3);
    expect(dialog.offsetHeight).toBe(WINDOW - 2 * ROOT_FONT);
    resize(dialog, { natural: 100 });
    expect(dialog.offsetHeight).toBe(WINDOW - 2 * ROOT_FONT);
  });

  it("starts no lower than the least height, so a short record keeps one height from the first tab on", () => {
    natural = 300;
    const dialog = draw(true);
    expect(dialog.offsetHeight).toBe(36 * ROOT_FONT);
    resize(dialog, { natural: 480 });
    expect(dialog.offsetHeight).toBe(36 * ROOT_FONT);
  });

  it("starts over at a new width, where every tab wraps anew", () => {
    const dialog = draw(true);
    resize(dialog, { natural: 600, width: 900 });
    expect(dialog.offsetHeight).toBe(600);
  });

  it("leaves a record without tabs, one outside a dialog, and a dialog whose record is gone as they are", () => {
    expect(draw(false).style.minHeight).toBe("");
    expect(draw(true, "region").style.minHeight).toBe("");
    const dialog = draw(true);
    expect(dialog.style.minHeight).not.toBe("");
    draw(false);
    expect(dialog.style.minHeight).toBe("");
  });
});
