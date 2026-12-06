import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, SettingsForm, type RecordFormProps, type RecordFormSection } from "../record-form";

/**
 * With `markChanges` a field whose value, or unit, differs from the one the form opened with is
 * marked and shows its previous amount beside the input; without it the form draws as before.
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
const keep = { kind: "number", key: "keep", label: "Keep", value: 12, units } as const;
const count = { kind: "number", key: "count", label: "Count", value: 1, unit: "times", min: 0, max: 9 } as const;
const free = { kind: "number", key: "free", label: "Free", value: 2, changeMark: false } as const;
const held = { kind: "number", key: "held", label: "Held", value: 3, changeMark: "reserved" } as const;
const via = { kind: "radio", key: "via", label: "Via", cards: true, value: "A", options: [{ value: "A", label: "A" }, { value: "B", label: "B" }] } as const;
const note = { kind: "text", key: "note", label: "Note", value: "" } as const;

const derive: NonNullable<RecordFormProps["derive"]> = (values, changed) =>
  changed === "keepUnit" ? { keep: values.keepUnit === "DAY" ? Number(values.keep) * 30 : Number(values.keep) / 30 } : undefined;

const plainSections: readonly RecordFormSection[] = [{ key: "s", fields: [keep, count, free, held, via, note] }];

function render(node: ReturnType<typeof createElement>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: node }) })));
}

function mount(props: Partial<RecordFormProps> = {}) {
  render(createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections: plainSections, derive, markChanges: true, ...props }));
}

const fieldOf = (key: string) => host?.querySelector(`[data-record-field="${key}"]`) as HTMLElement;
const amountOf = (key: string) => fieldOf(key).querySelector("input") as HTMLInputElement;
const trigger = () => fieldOf("keep").querySelector('[role="combobox"]') as HTMLElement;
const rowOf = (key: string) => fieldOf(key).closest('[data-slot="console-setting-row"]') as HTMLElement;
const marks = () => [...(host?.querySelectorAll('[data-part="console-record-field"], [data-part-mark], [data-mark], [data-slot="console-field-previous"]') ?? [])];

function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function press(button: Element | null | undefined) {
  await act(async () => (button as HTMLElement).click());
  await act(async () => void (await Promise.resolve()));
}

async function choose(select: HTMLElement, label: string) {
  await act(async () => {
    select.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  });
  const option = [...document.querySelectorAll('[role="option"]')].find((one) => one.textContent === label) as HTMLElement;
  await act(async () => {
    option.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });
}

describe("the changed state of a field", () => {
  it("marks nothing on open", () => {
    mount({ sections: [{ key: "s", fields: [keep, count, free, via, note] }] });
    expect(marks()).toEqual([]);
  });

  it("marks a changed field and shows its previous value, described to the input", () => {
    mount();
    type(amountOf("count"), "4");
    expect(fieldOf("count").getAttribute("data-part-mark")).toBe("changed");
    const previous = fieldOf("count").querySelector('[data-slot="console-field-previous"]') as HTMLElement;
    expect(previous.querySelector("del")?.textContent).toBe("recordForm.previousAmount");
    const hidden = previous.querySelector("[id]") as HTMLElement;
    expect(hidden.textContent).toBe("recordForm.previousValue");
    expect(amountOf("count").getAttribute("aria-describedby")).toContain(hidden.id);
    expect((fieldOf("count").querySelector("label") as HTMLLabelElement).htmlFor).toBe(amountOf("count").id);
  });

  it("removes the mark once the value is back", () => {
    mount();
    type(amountOf("count"), "4");
    type(amountOf("count"), "1");
    expect(fieldOf("count").hasAttribute("data-part-mark")).toBe(false);
    expect(fieldOf("count").querySelector('[data-slot="console-field-previous"]')).toBeNull();
  });

  it("a unit switched there and back leaves no mark", async () => {
    mount();
    await choose(trigger(), "days");
    expect(fieldOf("keep").getAttribute("data-part-mark")).toBe("changed");
    expect(amountOf("keep").value).toBe("360");
    expect(fieldOf("keep").querySelector('[data-slot="console-unit-number"] [data-slot="console-field-previous"]')).not.toBeNull();
    await choose(trigger(), "months");
    expect(amountOf("keep").value).toBe("12");
    expect(fieldOf("keep").hasAttribute("data-part-mark")).toBe(false);
  });

  it("never marks a field with changeMark: false", () => {
    mount();
    type(amountOf("free"), "7");
    expect(fieldOf("free").hasAttribute("data-part-mark")).toBe(false);
    expect(fieldOf("free").querySelector('[data-slot="console-field-previous"]')).toBeNull();
  });

  it("marks a reserved field without a previous value", () => {
    mount();
    expect(fieldOf("held").getAttribute("data-part-mark")).toBe("reserved");
    type(amountOf("held"), "8");
    expect(fieldOf("held").getAttribute("data-part-mark")).toBe("reserved");
    expect(fieldOf("held").querySelector('[data-slot="console-field-previous"]')).toBeNull();
  });

  it("leaves the cards of a choice on their own part", () => {
    mount();
    expect(fieldOf("via").getAttribute("data-part")).toBe("console-choice-field");
    expect(fieldOf("via").hasAttribute("data-part-mark")).toBe(false);
  });

  it("marks a settings row", () => {
    mount({ sections: [{ key: "s", rows: true, fields: [keep] }] });
    expect(rowOf("keep").hasAttribute("data-mark")).toBe(false);
    type(amountOf("keep"), "6");
    expect(rowOf("keep").getAttribute("data-mark")).toBe("changed");
  });

  it("clears the marks of a SettingsForm once it saved", async () => {
    render(createElement(SettingsForm, { sections: [{ key: "s", fields: [count] }], markChanges: true, onSave: () => undefined }));
    type(amountOf("count"), "4");
    expect(fieldOf("count").getAttribute("data-part-mark")).toBe("changed");
    const save = [...(host?.querySelectorAll("button") ?? [])].find((one) => one.textContent?.includes("save"));
    await press(save);
    expect(fieldOf("count").hasAttribute("data-part-mark")).toBe(false);
    expect(fieldOf("count").querySelector('[data-slot="console-field-previous"]')).toBeNull();
  });

  it("default: with markChanges but no change, no kind of field draws a mark", () => {
    mount();
    // the reserved field is the one mark a form may draw on open
    expect(marks().filter((one) => !fieldOf("held").contains(one))).toEqual([]);
    expect(amountOf("count").hasAttribute("aria-describedby")).toBe(false);
    expect(amountOf("keep").hasAttribute("aria-describedby")).toBe(false);
  });

  it("default: without markChanges, a change draws no mark and no previous value in any kind of field", () => {
    mount({ markChanges: undefined, sections: [{ key: "s", fields: [keep, count, held, via, note] }] });
    type(amountOf("count"), "4");
    type(amountOf("keep"), "6");
    expect(marks()).toEqual([]);
    expect(amountOf("count").hasAttribute("aria-describedby")).toBe(false);
    expect(amountOf("keep").hasAttribute("aria-describedby")).toBe(false);
    expect((fieldOf("count").querySelector("label") as HTMLLabelElement).htmlFor).toBe(amountOf("count").id);
  });

  it("default: without markChanges a settings row draws no mark", () => {
    mount({ markChanges: undefined, sections: [{ key: "s", rows: true, fields: [keep] }] });
    type(amountOf("keep"), "6");
    expect(marks()).toEqual([]);
  });
});
