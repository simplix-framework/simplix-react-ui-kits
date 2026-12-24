import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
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

function draw(field: RecordFormField): HTMLButtonElement {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Visit", submitLabel: "Save", sections: [{ key: "main", fields: [field] }] }) })));
  return host.querySelector('[role="combobox"]') as HTMLButtonElement;
}

describe.each(["tree", "treeMulti"] as const)("a %s field whose tree was not read", (kind) => {
  it("says so in its open list and reads again", () => {
    const onRetry = vi.fn();
    const control = draw({ kind, key: "host", label: "Host", nodes: [], unread: "failed", onRetry });
    act(() => control.click());
    const said = document.querySelector('[role="alert"][data-slot="field-combobox-status"]');
    expect(said?.textContent).toContain("field.optionsFailed");
    expect(document.body.textContent).not.toContain("list.noResults");
    act(() => (said?.querySelector("button") as HTMLButtonElement).click());
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("is closed with the reason under it for an account that may not read the tree", () => {
    const control = draw({ kind, key: "host", label: "Host", nodes: [], unread: "denied" });
    expect(control.disabled).toBe(true);
    expect(host?.textContent).toContain("field.optionsDenied");
  });
});
