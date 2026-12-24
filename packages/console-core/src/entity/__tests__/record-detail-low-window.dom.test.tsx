import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ActionBarStackProvider, UIProvider } from "@simplix-react/ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PeekTitleContext } from "../../layout/peek-body";
import { LOW_PHONE_WINDOW } from "../../layout/window-size";
import { RecordDetail } from "../record-detail";

// The test document lays nothing out, so every element is given one width: what folds is held by the
// framework's own tests of the bar. Held here is which of the bar's two layouts a record asks for.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let host: HTMLDivElement;
let root: Root;
let low = false;

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === LOW_PHONE_WINDOW ? low : false, media: query, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} }));
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(80);
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Whether the foot of a record under a phone's shell takes two lines. */
function stacked(isLow: boolean, peekTitle?: string): boolean {
  low = isLow;
  const detail = createElement(RecordDetail, { title: "Record", sections: [], onClose: () => {}, edit: { label: "Edit", onClick: () => {} }, actions: [{ label: "Approve", onClick: () => {} }] });
  const framed = peekTitle === undefined ? detail : createElement(PeekTitleContext.Provider, { value: peekTitle }, detail);
  act(() => root.render(createElement(UIProvider, { children: createElement(ActionBarStackProvider, { stack: true, children: framed }) })));
  return host.querySelector('[data-slot="action-bar-rule"]') !== null;
}

describe("a record's foot in a phone's window with little height", () => {
  it("takes two lines on a phone, as every foot there", () => {
    expect(stacked(false)).toBe(true);
  });

  it("takes one line where the window is low", () => {
    expect(stacked(true)).toBe(false);
    expect(host.textContent).toContain("Edit");
  });

  it("keeps the foot of a dialog the record is read in", () => {
    expect(stacked(true, "Record")).toBe(true);
  });
});
