import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * The screen's own check (`fieldErrors`) is shown on its field as the values stand and holds the
 * submit while one stands; a `number` field keeps a value outside its bounds and says why at once,
 * with one bound or both, unless it asks for `clamp`. Every other error waits for a submit attempt.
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
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const keep = { kind: "number", key: "keep", label: "Keep", value: 12, min: 1, max: 36, unit: "months", outOfRange: "refuse" } as const;
const plainKeep = { kind: "number", key: "keep", label: "Keep", value: 12, min: 1, max: 36, unit: "months" } as const;
const clampKeep = { ...plainKeep, outOfRange: "clamp" } as const;
const name = { kind: "text", key: "name", label: "Name", value: "", required: true } as const;
const fieldErrors: NonNullable<RecordFormProps["fieldErrors"]> = (values) => ({
  keep: Number(values.keep) < 10 && values.keep !== null ? "Shorter than the send log" : undefined,
  ghost: "Never drawn",
});

const onSubmit = vi.fn();

beforeEach(() => onSubmit.mockClear());

function mount(props: Partial<RecordFormProps> = {}, number: RecordFormProps["sections"][number]["fields"][number] = keep) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const form = createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections: [{ key: "s", fields: [name, number] }], onSubmit, ...props });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: form }) })));
}

const fieldOf = (key: string) => host?.querySelector(`[data-record-field="${key}"]`) as HTMLElement;
const amount = () => fieldOf("keep").querySelector("input") as HTMLInputElement;
const nameInput = () => fieldOf("name").querySelector("input") as HTMLInputElement;
const submitButton = () => host?.querySelector('button[type="submit"]') as HTMLButtonElement;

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

const nextFrame = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))));

describe("the screen's live errors", () => {
  beforeEach(() => mount({ fieldErrors }));

  it("shows the screen's message before any submit and drops it once fixed", () => {
    type(amount(), "7");
    expect(fieldOf("keep").querySelector('[role="alert"]')?.textContent).toContain("Shorter than the send log");
    type(amount(), "20");
    expect(fieldOf("keep").querySelector('[role="alert"]')).toBeNull();
  });

  it("keeps one alert while its text stands", () => {
    type(amount(), "7");
    const first = fieldOf("keep").querySelector('[role="alert"]');
    expect(first).not.toBeNull();
    type(amount(), "8");
    expect(fieldOf("keep").querySelector('[role="alert"]')).toBe(first);
  });

  it("holds the submit while one stands and focuses its field", async () => {
    type(nameInput(), "Ada");
    type(amount(), "7");
    await press(submitButton());
    await nextFrame();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(amount());
  });

  it("still waits for a submit to say a required field is empty", async () => {
    expect(fieldOf("name").textContent).not.toContain("recordForm.errors.required");
    await press(submitButton());
    expect(fieldOf("name").textContent).toContain("recordForm.errors.required");
  });

  it("says a required field's own sentence where it has one, on the field and in the summary", async () => {
    act(() => root?.unmount());
    host?.remove();
    const either = { ...name, required: true, requiredText: "Name a company or a visitor", hint: "Name a company or a visitor" } as const;
    mount({ sections: [{ key: "s", fields: [either, keep] }] });
    const said = () => (fieldOf("name").textContent ?? "").split("Name a company or a visitor").length - 1;
    expect(fieldOf("name").querySelector('[role="alert"]')).toBeNull();
    expect(said()).toBe(1);
    await press(submitButton());
    expect(fieldOf("name").querySelector('[role="alert"]')?.textContent).toContain("Name a company or a visitor");
    // The hint and the error say one thing, so it stands once.
    expect(said()).toBe(1);
    expect(host?.textContent).not.toContain("recordForm.errors.required");
  });

  it("ignores a message for a key no drawn field holds", async () => {
    type(nameInput(), "Ada");
    await press(submitButton());
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(host?.textContent).not.toContain("Never drawn");
  });

  it("lists the field with a live error in the summary only after a submit", async () => {
    type(amount(), "7");
    expect(host?.querySelector('[data-slot="console-form-error-card"]')).toBeNull();
    await press(submitButton());
    expect(host?.querySelector('[data-slot="console-form-error-card"]')?.textContent).toContain("Keep");
  });
});

describe("the screen's message about the field being typed in", () => {
  const said = () => fieldOf("keep").querySelector('[role="alert"]')?.textContent;
  const enter = (input: HTMLInputElement) => act(() => input.focus());
  beforeEach(() => mount({ fieldErrors }));

  it("waits until the reader leaves the field", () => {
    enter(amount());
    type(amount(), "7");
    expect(said()).toBeUndefined();
    enter(nameInput());
    expect(said()).toContain("Shorter than the send log");
  });

  it("goes as it is corrected and comes back as it is broken again, once it was said", () => {
    enter(amount());
    type(amount(), "7");
    enter(nameInput());
    enter(amount());
    expect(said()).toContain("Shorter than the send log");
    type(amount(), "12");
    expect(said()).toBeUndefined();
    type(amount(), "8");
    expect(said()).toContain("Shorter than the send log");
  });

  it("is said by the press that asks to save, which it holds", async () => {
    type(nameInput(), "Ada");
    enter(amount());
    type(amount(), "7");
    act(() => host?.querySelector("form")?.requestSubmit());
    await nextFrame();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(said()).toContain("Shorter than the send log");
  });

  it("does not wait for a message about another field", () => {
    act(() => root?.unmount());
    host?.remove();
    mount({ fieldErrors: (values) => ({ keep: values.name === "Ada" ? "Taken by Ada" : undefined }) });
    enter(nameInput());
    type(nameInput(), "Ada");
    expect(said()).toContain("Taken by Ada");
  });
});

describe("a number with decimals", () => {
  it("is refused at once by a field of whole numbers, and holds the submit", async () => {
    mount({}, { kind: "number", key: "keep", label: "Keep", value: 12 });
    type(nameInput(), "Ada");
    type(amount(), "1.5");
    expect(amount().value).toBe("1.5");
    expect(fieldOf("keep").querySelector('[role="alert"]')?.textContent).toBe("recordForm.errors.notWhole");
    await press(submitButton());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("is taken by a field that says so", async () => {
    mount({}, { kind: "number", key: "keep", label: "Keep", value: 12, decimals: true });
    type(nameInput(), "Ada");
    type(amount(), "1.5");
    await press(submitButton());
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ keep: 1.5 });
  });
});

describe("outOfRange refuse", () => {
  beforeEach(() => mount());

  it("keeps 40 in a 1~36 box and says why at once", () => {
    type(amount(), "40");
    expect(amount().value).toBe("40");
    expect(fieldOf("keep").textContent).toContain("recordForm.errors.outOfRange");
  });

  it("an emptied refuse box shows no range error", async () => {
    type(nameInput(), "Ada");
    type(amount(), "");
    expect(fieldOf("keep").textContent).not.toContain("recordForm.errors.outOfRange");
    await press(submitButton());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("holds the submit while the value stands outside the bounds", async () => {
    type(nameInput(), "Ada");
    type(amount(), "40");
    await press(submitButton());
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("a number field that names no outOfRange", () => {
  it("keeps 40 in a 1~36 box, through the blur too, and says the limit at once", () => {
    mount({}, plainKeep);
    type(amount(), "40");
    act(() => amount().blur());
    expect(amount().value).toBe("40");
    expect(fieldOf("keep").querySelector('[role="alert"]')?.textContent).toContain("recordForm.errors.outOfRange");
    expect(amount().getAttribute("aria-invalid")).toBe("true");
  });

  it("keeps 0 under a minimum when focus leaves, where the box used to raise it", () => {
    mount({}, plainKeep);
    type(amount(), "0");
    act(() => {
      amount().focus();
      amount().blur();
    });
    expect(amount().value).toBe("0");
    expect(fieldOf("keep").textContent).toContain("recordForm.errors.outOfRange");
  });

  it("holds the submit while the value stands outside the bounds, and saves once it is inside", async () => {
    mount({}, plainKeep);
    type(nameInput(), "Ada");
    type(amount(), "40");
    await press(submitButton());
    expect(onSubmit).not.toHaveBeenCalled();
    type(amount(), "36");
    expect(fieldOf("keep").querySelector('[role="alert"]')).toBeNull();
    await press(submitButton());
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ keep: 36 });
  });

  it("names the one bound a field has, with its unit and without", () => {
    mount({}, { kind: "number", key: "keep", label: "Keep", value: 12, min: 10, unit: "minutes" });
    type(amount(), "5");
    expect(amount().value).toBe("5");
    expect(fieldOf("keep").querySelector('[role="alert"]')?.textContent).toBe("recordForm.errors.belowMin");
    act(() => root?.unmount());
    host?.remove();
    mount({}, { kind: "number", key: "keep", label: "Keep", value: 12, max: 99 });
    type(amount(), "100");
    expect(amount().value).toBe("100");
    expect(fieldOf("keep").querySelector('[role="alert"]')?.textContent).toBe("recordForm.errors.aboveMaxPlain");
  });

  it("holds its spinner to the bounds, since a press is no typed value", async () => {
    mount({}, { ...plainKeep, value: 36 });
    await press(fieldOf("keep").querySelector('button[aria-label="common.increase"]'));
    expect(amount().value).toBe("36");
    expect(fieldOf("keep").querySelector('[role="alert"]')).toBeNull();
  });

  it("does not refuse a value the reader cannot change", async () => {
    mount({}, { ...plainKeep, value: 40, disabled: true });
    expect(fieldOf("keep").querySelector('[role="alert"]')).toBeNull();
    type(nameInput(), "Ada");
    await press(submitButton());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("says the limit inside a repeat row and holds the submit there too", async () => {
    const rows = { kind: "repeat", key: "rows", label: "Rows", initialRows: 1, columns: [{ kind: "number", key: "count", label: "Count", value: 3, min: 1, max: 9 }] } as const;
    mount({}, rows);
    const cell = fieldOf("rows").querySelector('input[type="number"]') as HTMLInputElement;
    type(nameInput(), "Ada");
    type(cell, "12");
    expect(cell.value).toBe("12");
    expect(fieldOf("rows").querySelector('[role="alert"]')?.textContent).toContain("recordForm.errors.outOfRangePlain");
    await press(submitButton());
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("a number field that asks for clamp", () => {
  it("brings the value back inside the bounds and says nothing", () => {
    mount({}, clampKeep);
    type(amount(), "40");
    expect(amount().value).toBe("36");
    expect(host?.querySelector('[role="alert"]')).toBeNull();
  });
});

describe("a form using none of these options", () => {
  it("shows a required field's error only after a submit attempt", async () => {
    mount({}, plainKeep);
    expect(host?.querySelector('[role="alert"]')).toBeNull();
    await press(submitButton());
    expect(fieldOf("name").querySelector('[role="alert"]')?.textContent).toContain("recordForm.errors.required");
    expect(host?.querySelector('[data-slot="console-form-error-card"]')).not.toBeNull();
  });
});
