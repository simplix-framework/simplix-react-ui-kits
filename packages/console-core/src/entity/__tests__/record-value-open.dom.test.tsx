import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ConsoleProductProvider, type ConsoleReferenceLook } from "../../identity/console-product";
import { RecordValueView, type RecordValue } from "../record-value";
import { recordLinesStyle, recordReferenceStyle } from "../record-value.style";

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
});

function inProduct(children: ReactNode, references?: ConsoleReferenceLook) {
  return createElement(UIProvider, {
    children: createElement(ConsoleProductProvider, { subjects: {}, brand: null, ...(references ? { references } : {}), children }),
  });
}

/** Draws a value inside a row that opens its own record when pressed, as a list row does. */
function drawInRow(value: RecordValue, references?: ConsoleReferenceLook) {
  const openRow = vi.fn();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root?.render(inProduct(createElement("div", { "data-row": "", onClick: openRow }, createElement(RecordValueView, { value })), references));
  });
  return { cell: host, openRow };
}

/**
 * A reference drawn by a product that chose the open button (`ConsoleProduct.references`): the name
 * in body text, and after it the peek trigger the detail panel draws, which opens the record's peek
 * and leaves the row's own press alone.
 */
describe("a reference drawn with an open button", () => {
  it("draws the name as plain text and the peek trigger after it, named by the name and the open word", () => {
    const { cell } = drawInRow({ link: "Mira Han", onClick: () => undefined }, "open");
    expect(cell.querySelector('[data-variant="link"]')).toBeNull();
    const reference = cell.querySelector('[data-slot="console-record-reference"]');
    expect(reference?.textContent).toContain("Mira Han");
    const open = reference?.querySelector<HTMLButtonElement>('[data-part="console-peek-trigger"]');
    expect(open?.getAttribute("aria-label")).toBe("Mira Han recordValue.openReference");
  });

  it("opens the peek from the button without opening the row's own record", () => {
    const peek = vi.fn();
    const { cell, openRow } = drawInRow({ link: "Mira Han", onClick: peek }, "open");
    act(() => cell.querySelector<HTMLButtonElement>('[data-part="console-peek-trigger"]')?.click());
    expect(peek).toHaveBeenCalledTimes(1);
    expect(openRow).not.toHaveBeenCalled();
  });

  it("leaves a press on the name to the row", () => {
    const peek = vi.fn();
    const { cell, openRow } = drawInRow({ link: "Mira Han", onClick: peek }, "open");
    act(() => cell.querySelector<HTMLElement>('[data-slot="console-record-reference"] span')?.click());
    expect(openRow).toHaveBeenCalledTimes(1);
    expect(peek).not.toHaveBeenCalled();
  });

  it("keeps the button a native button in the tab order, so Enter and Space open the peek", () => {
    const { cell } = drawInRow({ link: "Mira Han", onClick: () => undefined }, "open");
    const open = cell.querySelector<HTMLButtonElement>('[data-part="console-peek-trigger"]');
    expect(open?.tagName).toBe("BUTTON");
    expect(open?.getAttribute("type")).toBe("button");
    expect(open?.tabIndex).toBe(0);
  });

  it("draws a person's avatar before the name and the button", () => {
    const { cell } = drawInRow({ link: "Mira Han", onClick: () => undefined, avatar: "u1" }, "open");
    expect(cell.querySelector('[data-slot="console-initials-avatar"]')).not.toBeNull();
    expect(cell.querySelector('[data-part="console-peek-trigger"]')).not.toBeNull();
  });

  // Stretched over the field, the link was a bar with its words in the middle.
  it("draws a link over a line of its own as wide as its words, from the start edge", () => {
    const { cell } = drawInRow({ link: "No recipients", sub: "Set them at the desk.", href: "/desk" });
    const link = cell.querySelector("a");
    expect(link?.textContent).toBe("No recipients");
    expect(link?.parentElement?.className.split(" ")).toContain("items-start");
  });

  it("draws a reference that opens nothing, or opens an address, as it did", () => {
    for (const value of [{ link: "Mira Han" }, { link: "Mira Han", href: "/users?id=u1" }] as const) {
      const out = renderToStaticMarkup(inProduct(createElement(RecordValueView, { value }), "open"));
      expect(out).toBe(renderToStaticMarkup(inProduct(createElement(RecordValueView, { value }))));
    }
  });

  it("draws exactly today's link for a product that names no look", () => {
    const value: RecordValue = { link: "Mira Han", onClick: () => undefined, avatar: "u1", sub: "Operator" };
    const bare = renderToStaticMarkup(createElement(UIProvider, { children: createElement(RecordValueView, { value }) }));
    expect(renderToStaticMarkup(inProduct(createElement(RecordValueView, { value })))).toBe(bare);
    expect(renderToStaticMarkup(inProduct(createElement(RecordValueView, { value }), "link"))).toBe(bare);
    expect(bare).toContain('data-variant="link"');
  });
});

/**
 * Where a finger presses, the button covers its name in a record's field and in its head, and a list
 * leaves the name to its row (F-C-167). The place decides, so no caller states it.
 */
describe("a reference under a finger", () => {
  const finger = recordReferenceStyle.base.split(" ").filter((name) => name.startsWith("pointer-coarse:"));

  it("grows its button over the name in a record's field and head alone", () => {
    expect(finger.length).toBeGreaterThan(0);
    for (const name of finger) expect(name).toMatch(/^pointer-coarse:in-\[\[data-slot=field-detail-value\],\[data-slot=console-record-head-figure-value\]\]:/);
    expect(finger.some((name) => name.endsWith("[&>button]:after:absolute"))).toBe(true);
  });

  it("stays one control, named once", () => {
    const { cell } = drawInRow({ link: "Mira Han", onClick: () => undefined }, "open");
    expect(cell.querySelectorAll("button, a, [tabindex]")).toHaveLength(1);
  });

  it("gives references under one another a line of their own each, at least 32px high", () => {
    const { cell } = drawInRow({ lines: [{ link: "1F", onClick: () => undefined }, { link: "2F", onClick: () => undefined }] }, "open");
    const lines = cell.querySelector('[data-part="console-record-lines"]');
    expect(lines?.querySelectorAll('[data-slot="console-record-reference"]')).toHaveLength(2);
    expect(recordLinesStyle.base).toContain(":min-h-8");
    expect(recordLinesStyle.base).toContain("[--reference-reach:0.375rem]");
  });
});

describe("the open word", () => {
  it("reads 열기, Open and 開く", () => {
    expect(ko.recordValue.openReference).toBe("열기");
    expect(en.recordValue.openReference).toBe("Open");
    expect(ja.recordValue.openReference).toBe("開く");
  });
});

describe("a linked name longer than its field", () => {
  it("wraps in a record's field alone, where a list's cell keeps one line", () => {
    const link = drawInRow({ link: "A visit named by its day, its first visitor and its purpose", href: "/visits/1" }).cell.querySelector<HTMLElement>("a");
    expect(link?.className).toContain("in-[[data-slot=field-detail-value]]:whitespace-normal");
    expect(link?.className.split(" ")).not.toContain("whitespace-normal");
  });

  it("breaks an address inside itself, which holds no space to break at", () => {
    const address = "https://www.example.com/watch?v=a-very-long-name-of-one-video";
    const link = drawInRow({ link: address, href: address }).cell.querySelector<HTMLElement>("a");
    expect(link?.className).toContain("in-[[data-slot=field-detail-value]]:wrap-anywhere");
  });
});
