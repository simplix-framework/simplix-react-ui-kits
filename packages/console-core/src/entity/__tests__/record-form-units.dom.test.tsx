import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ClientRefusal, RecordForm, type RecordFormProps } from "../record-form";
import { unitNumberStyle, unitSelectBoxStyle, unitSelectMeasureStyle } from "../record-form-field-units.style";

/**
 * A number field with `units` draws its amount and a unit the reader selects as one group. The unit
 * is a form value of its own under its own key, and the option chosen gives the amount its bounds.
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
  // jsdom runs no frames and lays nothing out: the frame runs at once.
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
const keep = { kind: "number", key: "keep", label: "Keep", value: 12, required: true, units } as const;
const plain = { kind: "number", key: "plain", label: "Plain", value: 3, unit: "times", min: 0, max: 9 } as const;

const derive = vi.fn<NonNullable<RecordFormProps["derive"]>>(() => undefined);
const onValuesChange = vi.fn();
const onCancel = vi.fn();

function mount(props: Partial<RecordFormProps> = {}, field: RecordFormProps["sections"][number]["fields"][number] = keep) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const form = createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections: [{ key: "s", fields: [field, plain] }], derive, onValuesChange, onCancel, ...props });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: form }) })));
}

const fieldOf = (key: string) => host?.querySelector(`[data-record-field="${key}"]`) as HTMLElement;
const trigger = () => fieldOf("keep").querySelector('[role="combobox"]') as HTMLElement;
const amount = () => fieldOf("keep").querySelector("input") as HTMLInputElement;
const submitButton = () => host?.querySelector('button[type="submit"]') as HTMLButtonElement;
const cancelButton = () => [...(host?.querySelectorAll("button") ?? [])].find((one) => one.textContent?.includes("cancel")) as HTMLButtonElement;

/** Types the way a reader does: through the value setter React watches, then an input event. */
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

const nextFrame = () => act(async () => void (await Promise.resolve()));

describe("a number field of a RecordForm with units", () => {
  it("draws the amount and the unit as one group, the unit named after the field", () => {
    mount();
    const group = fieldOf("keep").querySelector('[data-slot="console-unit-number"]');
    expect(group?.querySelector('[data-slot="number-input"]')).not.toBeNull();
    expect(trigger().getAttribute("data-part")).toBe("console-unit-select");
    expect(trigger().getAttribute("aria-label")).toBe("recordForm.unitOf");
    expect(trigger().textContent).toContain("months");
  });

  it("sizes the unit to its longest option with a hidden measure that no one reaches", () => {
    mount();
    const box = fieldOf("keep").querySelector('[data-slot="console-unit-select-box"]') as HTMLElement;
    expect(box.contains(trigger())).toBe(true);
    const measure = box.querySelector('[data-slot="console-unit-select-measure"]') as HTMLSelectElement;
    expect(measure.tagName).toBe("SELECT");
    expect(measure.getAttribute("aria-hidden")).toBe("true");
    expect(measure.tabIndex).toBe(-1);
    expect([...measure.options].map((option) => option.textContent)).toEqual(["days", "months"]);
  });

  it("declares an amount box of four digits at least and a unit that keeps its measured width", () => {
    // jsdom has no layout and the classes live in the generated stylesheet, so the declared sizing is asserted.
    // The group is as wide as its parts, never stretched to the hint under it.
    expect(unitNumberStyle.base).toContain("w-fit");
    // The amount keeps room for four digits; the framework's field is shrinkable to nothing (`min-w-0`).
    expect(unitNumberStyle.base).toContain("[&_[data-slot=number-input-field]]:min-w-10");
    // The trigger is `w-full`, which made it take the whole group as its basis; the box it sits in does not shrink.
    expect(unitSelectBoxStyle.base).toContain("inline-grid");
    expect(unitSelectBoxStyle.base).toContain("shrink-0");
    expect(unitSelectBoxStyle.base).toContain("[&>*]:col-start-1");
    expect(unitSelectBoxStyle.base).toContain("[&>*]:row-start-1");
    expect(unitSelectMeasureStyle.base).toContain("invisible");
  });

  it("writes the chosen unit under its own key and hands that key to derive", async () => {
    mount();
    await choose(trigger(), "days");
    expect(derive).toHaveBeenLastCalledWith(expect.objectContaining({ keep: 12, keepUnit: "DAY" }), "keepUnit");
  });

  it("takes its bounds from the chosen unit and keeps its width", async () => {
    mount();
    expect(amount().getAttribute("max")).toBe("36");
    const width = amount().style.width;
    await choose(trigger(), "days");
    expect(amount().getAttribute("max")).toBe("1095");
    expect(amount().style.width).toBe(width);
  });

  it("writes null when the box is emptied", () => {
    mount();
    type(amount(), "");
    expect(onValuesChange).toHaveBeenLastCalledWith(expect.objectContaining({ keep: null }));
  });

  it("counts a unit-only change as a change of the form", async () => {
    onCancel.mockClear();
    mount();
    await choose(trigger(), "days");
    await press(cancelButton());
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("marks a refusal of the unit key on its field", async () => {
    mount({ onSubmit: () => Promise.reject(new ClientRefusal([{ field: "keepUnit", message: "Unit not allowed" }])) });
    await press(submitButton());
    expect(fieldOf("keep").textContent).toContain("Unit not allowed");
  });

  it("focuses the amount, not the unit, when a submit is held by the field", async () => {
    mount({}, { ...keep, value: null });
    await press(submitButton());
    await nextFrame();
    expect(document.activeElement).toBe(amount());
  });

  it("default: draws a number field without units as before", () => {
    mount();
    const f = fieldOf("plain");
    expect(f.querySelector('[data-slot="console-unit-number"], [role="combobox"]')).toBeNull();
    expect(f.querySelector('[data-slot="number-input-suffix"]')?.textContent).toBe("times");
  });
});
