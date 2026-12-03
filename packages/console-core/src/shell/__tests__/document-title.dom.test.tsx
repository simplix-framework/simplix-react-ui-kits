import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { setDocumentProductTitle, useDocumentTitle } from "../document-title";

function Page({ heading }: { readonly heading?: string }) {
  useDocumentTitle(heading);
  return null;
}

let root: Root | undefined;

function show(heading?: string) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root?.render(createElement(Page, { heading })));
}

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  document.title = "Served Name";
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
});

describe("setDocumentProductTitle", () => {
  it("renames the product after the heading a page already published", () => {
    show("2026 Holidays");
    expect(document.title).toBe("2026 Holidays - Served Name");

    act(() => setDocumentProductTitle("Visitor System"));

    expect(document.title).toBe("2026 Holidays - Visitor System");
  });

  it("names a page opened afterwards with the product set, not the served title", () => {
    act(() => setDocumentProductTitle("Visitor System"));
    show("Users");

    expect(document.title).toBe("Users - Visitor System");
  });

  it("leaves the product alone in the tab when no page names itself", () => {
    act(() => setDocumentProductTitle("Visitor System"));

    expect(document.title).toBe("Visitor System");
  });
});

describe("two page headers at once", () => {
  function Both({ outer, inner }: { readonly outer: string; readonly inner?: string }) {
    useDocumentTitle(outer);
    return inner === undefined ? null : createElement(Page, { heading: inner });
  }

  function mount(element: ReturnType<typeof createElement>) {
    const host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => root?.render(element));
  }

  it("names the tab after the header opened last, and after the one left when that closes", () => {
    act(() => setDocumentProductTitle("Visitor System"));
    mount(createElement(Both, { outer: "Spaces" }));
    act(() => root?.render(createElement(Both, { outer: "Spaces", inner: "Main building" })));
    expect(document.title).toBe("Main building - Visitor System");

    act(() => root?.render(createElement(Both, { outer: "Spaces" })));

    expect(document.title).toBe("Spaces - Visitor System");
  });

  it("keeps the header opened last on the tab when the one beneath it renames itself", () => {
    act(() => setDocumentProductTitle("Visitor System"));
    mount(createElement(Both, { outer: "Spaces" }));
    act(() => root?.render(createElement(Both, { outer: "Spaces", inner: "Main building" })));

    act(() => root?.render(createElement(Both, { outer: "Spaces (3)", inner: "Main building" })));
    expect(document.title).toBe("Main building - Visitor System");

    act(() => root?.render(createElement(Both, { outer: "Spaces (3)" })));
    expect(document.title).toBe("Spaces (3) - Visitor System");
  });

  it("keeps the remaining header when a product renamed after one closed", () => {
    act(() => setDocumentProductTitle("Visitor System"));
    mount(createElement(Both, { outer: "Spaces" }));
    act(() => root?.render(createElement(Both, { outer: "Spaces", inner: "Main building" })));
    act(() => root?.render(createElement(Both, { outer: "Spaces" })));

    act(() => setDocumentProductTitle("VMS"));

    expect(document.title).toBe("Spaces - VMS");
  });
});
