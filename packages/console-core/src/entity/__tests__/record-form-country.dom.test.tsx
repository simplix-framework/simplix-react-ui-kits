import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom lays nothing out: the popover's list measures and scrolls nothing.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("CSS", { escape: (value: string) => value });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

async function draw(value: string, onSubmit: RecordFormProps["onSubmit"], searchable?: boolean, locatable?: boolean) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const sections: RecordFormProps["sections"] = [{ key: "main", fields: [{ key: "nationality", kind: "country", label: "Nationality", value, searchable, locatable }] }];
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Visitor", submitLabel: "Save", sections, onSubmit }) }));
    await Promise.resolve();
  });
  return host;
}

async function press(element: Element | null | undefined) {
  await act(async () => {
    element?.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, button: 0 }));
    element?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
    element?.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0 }));
    await Promise.resolve();
  });
}

describe("a RecordForm country field", () => {
  it("opens a list the reader searches, and keeps the picked country's code", async () => {
    const sent = vi.fn();
    const form = await draw("", sent);
    const field = form.querySelector('[data-record-field="nationality"]');
    await press(field?.querySelector("[role=combobox]"));
    const search = document.querySelector<HTMLInputElement>("[cmdk-input]");
    expect(search).not.toBeNull();
    await press(document.querySelector('[cmdk-item][data-value="JP"]'));
    await act(async () => {
      form.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });
    expect(sent).toHaveBeenCalledWith(expect.objectContaining({ nationality: "JP" }));
  });

  it("opens its list with no search input when it is not searchable", async () => {
    const sent = vi.fn();
    const form = await draw("", sent, false);
    await press(form.querySelector('[data-record-field="nationality"] [role=combobox]'));
    expect(document.querySelector("[cmdk-input]")).toBeNull();
    await press(document.querySelector('[cmdk-item][data-value="JP"]'));
    await act(async () => {
      form.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });
    expect(sent).toHaveBeenCalledWith(expect.objectContaining({ nationality: "JP" }));
  });

  it("draws the button for the reader's own country unless it is not locatable", async () => {
    const located = await draw("", vi.fn());
    expect(located.querySelector('[data-record-field="nationality"] [data-slot="field-detect-button"]')).not.toBeNull();
    act(() => root?.unmount());
    host?.remove();
    const plain = await draw("", vi.fn(), true, false);
    expect(plain.querySelector('[data-record-field="nationality"] [data-slot="field-detect-button"]')).toBeNull();
  });
});
