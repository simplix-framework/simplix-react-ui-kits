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
