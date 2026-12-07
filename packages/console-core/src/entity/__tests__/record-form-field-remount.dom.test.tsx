import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps, type RecordFormSection } from "../record-form";
import type { RecordFormField } from "../record-form-types";

/**
 * A field keeps its control while what a change brings appears beside it (the previous amount of
 * `markChanges`, the clear button of a time, the peek button of a reference): the input the reader
 * is typing into stays the same element and keeps the focus, so a second keystroke lands in it.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

const router: RouterAdapter = {
  navigate: () => undefined,
  getSearchParams: () => new URLSearchParams(),
  setSearchParams: () => undefined,
  useCurrentPath: () => "/policy",
  useBlocker: () => undefined,
};

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    run(0);
    return 0;
  });
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  Element.prototype.releasePointerCapture = vi.fn();
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined }));
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const units = {
  key: "keepUnit",
  value: "MONTH",
  options: [
    { value: "DAY", label: "days", min: 1, max: 1095 },
    { value: "MONTH", label: "months", min: 1, max: 36 },
  ],
};
const fixedUnit = { kind: "number", key: "amount", label: "Amount", value: 36, unit: "months", min: 1, max: 120 } as const;
const plain = { kind: "number", key: "amount", label: "Amount", value: 3 } as const;
const withUnits = { kind: "number", key: "amount", label: "Amount", value: 12, units } as const;
const text = { kind: "text", key: "amount", label: "Amount", value: "" } as const;

function mount(fields: readonly RecordFormField[], props: Partial<RecordFormProps> = {}) {
  const sections: readonly RecordFormSection[] = [{ key: "s", fields }];
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const form = createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections, markChanges: true, ...props });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: form }) })));
}

const fieldOf = (key: string) => host?.querySelector(`[data-record-field="${key}"]`) as HTMLElement;
const inputOf = (key: string) => fieldOf(key).querySelector("input:not([type=hidden])") as HTMLInputElement;

/**
 * One keystroke as a browser delivers it to a focused input: key down, the new value, key up. The
 * first key replaces the whole value, as it does when the input selects its text on focus.
 */
function key(input: HTMLInputElement, char: string, replace = false) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    input.dispatchEvent(new KeyboardEvent("keydown", { key: char, bubbles: true }));
    setter?.call(input, replace ? char : input.value + char);
    input.dispatchEvent(new InputEvent("input", { bubbles: true, data: char, inputType: "insertText" }));
    input.dispatchEvent(new KeyboardEvent("keyup", { key: char, bubbles: true }));
  });
}

/** Focuses the field's input, types two characters one at a time over its value and checks the input survives the first. */
function typeTwo(fieldKey: string, first: string, second: string): HTMLInputElement {
  const input = inputOf(fieldKey);
  act(() => input.focus());
  key(input, first, true);
  expect(inputOf(fieldKey)).toBe(input);
  expect(document.activeElement).toBe(input);
  key(document.activeElement as HTMLInputElement, second);
  expect(inputOf(fieldKey)).toBe(input);
  expect(document.activeElement).toBe(input);
  return input;
}

describe("a field keeps its input while what a change brings appears", () => {
  it("a number with a fixed unit, in a section", () => {
    mount([fixedUnit]);
    const input = typeTwo("amount", "4", "8");
    expect(input.value).toBe("48");
    expect(fieldOf("amount").querySelector('[data-slot="console-field-previous"]')).not.toBeNull();
  });

  it("a number with a fixed unit, in a settings row", () => {
    mount([], { sections: [{ key: "s", rows: true, fields: [fixedUnit] }] });
    const input = typeTwo("amount", "4", "8");
    expect(input.value).toBe("48");
    expect(fieldOf("amount").querySelector('[data-slot="console-field-previous"]')).not.toBeNull();
  });

  it("a plain number", () => {
    mount([plain]);
    expect(typeTwo("amount", "4", "8").value).toBe("48");
  });

  it("a number with a unit select", () => {
    mount([withUnits]);
    expect(typeTwo("amount", "2", "4").value).toBe("24");
  });

  it("a number with a fixed unit, in a settings row of a form that does not mark changes", () => {
    mount([], { markChanges: undefined, sections: [{ key: "s", rows: true, fields: [fixedUnit] }] });
    expect(typeTwo("amount", "4", "8").value).toBe("48");
  });

  it("a text whose value brings a warning notice", () => {
    mount([text], { fieldNotices: (values) => (values.amount ? { amount: { text: "check it", tone: "warning" } } : {}) });
    expect(typeTwo("amount", "a", "b").value).toBe("ab");
  });

  it("a clearable time, whose clear button appears with the first value", () => {
    mount([{ kind: "time", key: "at", label: "At", value: "", clearable: true }]);
    const input = typeTwo("at", "1", "1");
    expect(input.value).toBe("11");
    expect(fieldOf("at").querySelector('button[aria-label="recordForm.clear"]')).not.toBeNull();
  });

  it("a reference with a peek, whose peek button appears with the first pick", async () => {
    const search = { options: [{ value: "u1", label: "Mira" }], loading: false, hasMore: false, onSearch: () => undefined };
    mount([{ kind: "reference", key: "owner", label: "Owner", value: "", search, peek: true, peekKind: "userAccount" }]);
    const trigger = fieldOf("owner").querySelector('[role="combobox"]') as HTMLElement;
    act(() => trigger.focus());
    await act(async () => trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    await act(async () => trigger.click());
    const box = document.querySelector('input[type="search"]') as HTMLInputElement;
    await act(async () => box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    expect(fieldOf("owner").querySelector('[role="combobox"]')).toBe(trigger);
    expect(fieldOf("owner").querySelector('button[aria-label="recordForm.peek"]')).not.toBeNull();
  });
});
