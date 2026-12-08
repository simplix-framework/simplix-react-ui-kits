import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * The screen's own check (`fieldErrors`) is shown on its field as the values stand and holds the
 * submit while one stands; a `number` field with `outOfRange: "refuse"` keeps a value outside its
 * bounds and says why at once. A form using neither shows errors after a submit attempt only.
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

describe("a form using none of these options", () => {
  it("clamps a number and shows nothing before a submit", () => {
    mount({}, plainKeep);
    type(amount(), "40");
    expect(amount().value).toBe("36");
    expect(host?.querySelector('[role="alert"]')).toBeNull();
  });

  it("shows a required field's error only after a submit attempt", async () => {
    mount({}, plainKeep);
    expect(host?.querySelector('[role="alert"]')).toBeNull();
    await press(submitButton());
    expect(fieldOf("name").querySelector('[role="alert"]')?.textContent).toContain("recordForm.errors.required");
    expect(host?.querySelector('[data-slot="console-form-error-card"]')).not.toBeNull();
  });
});
