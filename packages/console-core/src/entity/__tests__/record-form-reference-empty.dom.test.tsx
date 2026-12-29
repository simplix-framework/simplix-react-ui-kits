import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, type EntitySearch } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm } from "../record-form";
import type { RecordFormField } from "../record-form-types";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => undefined;
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  document.body.innerHTML = "";
});

const NOTHING: EntitySearch = { options: [], loading: false, hasMore: false, onSearch: () => undefined };

/** What the page says once the field's list is open. */
function opened(field: RecordFormField): string {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Visit", submitLabel: "Save", sections: [{ key: "main", fields: [field] }] }) })));
  act(() => host?.querySelector<HTMLElement>('[role="combobox"]')?.click());
  return document.body.textContent ?? "";
}

describe.each(["reference", "referenceMulti"] as const)("a %s field whose search found nothing", (kind) => {
  it("says what the screen gave for it", () => {
    const said = opened({ kind, key: "visitorId", label: "Visitor", search: NOTHING, emptyText: "Only earlier visitors are found." });
    expect(said).toContain("Only earlier visitors are found.");
    expect(said).not.toContain("filter.noOptions");
  });

  it("keeps the kit's own word where the screen gave none", () => {
    expect(opened({ kind, key: "visitorId", label: "Visitor", search: NOTHING })).toContain("filter.noOptions");
  });
});
