import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * A field of a record form takes `info`: a short explanation and the conditions its value meets,
 * behind a button beside its name. A field without it is drawn as before.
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

type Field = RecordFormProps["sections"][number]["fields"][number];

const infoOf = (values: Readonly<Record<string, unknown>>) => ({
  text: "Why twelve",
  checks: [{ label: "Longer than send log", state: Number(values.keep) > 6 ? ("met" as const) : ("unmet" as const) }],
});
const keep = { kind: "number", key: "keep", label: "Keep", value: 12, min: 1, max: 36, required: true, row: { covers: ["A"] }, info: infoOf } as const satisfies Field;
const units = { key: "keepUnit", value: "MONTH", options: [{ value: "MONTH", label: "months", min: 1, max: 36 }] };
const withUnits = { kind: "number", key: "span", label: "Span", value: 3, units, info: { text: "x" } } as const satisfies Field;
const cards = { kind: "radio", key: "mode", label: "Mode", value: "a", cards: true, options: [{ value: "a", label: "A" }, { value: "b", label: "B" }], info: { text: "x" } } as const satisfies Field;
const rowKind = { kind: "row", key: "grid", label: "Grid", columns: [{ key: "c", label: "C", kind: "text" }], info: { text: "x" } } as unknown as Field;
const part = { kind: "part", key: "free", label: "Free", value: 0, render: () => createElement("span", null, "body"), info: { text: "x" } } as unknown as Field;
const text = { kind: "text", key: "link", label: "Link", value: "", info: { text: "x" } } as const satisfies Field;
const suggested = { kind: "text", key: "city", label: "City", value: "", suggestions: ["Seoul"], info: { text: "x" } } as const satisfies Field;
const ignored = { kind: "number", key: "name", label: "Name", value: 1, min: 0, max: 9, info: { text: "x" } } as const satisfies Field;
const gridKinds: Field[] = [
  { kind: "number", key: "n", label: "N", value: 1, min: 0, max: 9 },
  { kind: "text", key: "t", label: "T", value: "" },
  { kind: "text", key: "s", label: "S", value: "", suggestions: ["Seoul"] },
  { kind: "select", key: "p", label: "P", value: "a", options: [{ value: "a", label: "A" }] },
  { ...withUnits, key: "u2", info: undefined } as Field,
  { ...cards, key: "c2", info: undefined } as Field,
  { ...rowKind, key: "r2", info: undefined } as Field,
  { ...part, key: "q2", info: undefined } as Field,
];

function mount(sections: RecordFormProps["sections"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const form = createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections, onCancel: vi.fn() });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: form }) })));
}
const rowsForm = () => mount([{ key: "s", rows: true, fields: [keep] }]);

const fieldOf = (key: string) => host?.querySelector(`[data-record-field="${key}"]`) as HTMLElement;
const infoButton = () => host?.querySelector('[data-part="console-field-info"]') as HTMLButtonElement;
const amount = () => fieldOf("keep").querySelector("input") as HTMLInputElement;
const submitButton = () => host?.querySelector('button[type="submit"]') as HTMLButtonElement;
const labelLineOf = (key: string) => fieldOf(key).querySelector("label")?.parentElement as HTMLElement;
const bodyOf = () => document.querySelector('[data-part="console-field-info-body"]') as HTMLElement | null;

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
async function key(target: Element | null, name: string) {
  await act(async () => {
    target?.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
  });
  // Radix hands the focus back in a timeout once the content has left.
  await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 10))));
}

describe("a field with info in a settings row", () => {
  it("names its button after the field", () => {
    rowsForm();
    expect(infoButton().getAttribute("aria-label")).toBe("recordForm.infoOf");
    expect(infoButton().getAttribute("aria-expanded")).toBe("false");
  });

  it("draws the button beside the visible name, and keeps the name bound to the input", () => {
    rowsForm();
    const name = host?.querySelector('[data-slot="console-setting-row-name"]') as HTMLElement;
    expect(name.contains(infoButton())).toBe(true);
    expect(name.querySelector("label")?.htmlFor).toBe(amount().id);
    expect(amount().id).not.toBe("");
  });

  it("opens on a press with the text and the checks, each with its hidden word", async () => {
    rowsForm();
    await press(infoButton());
    expect(bodyOf()?.textContent).toContain("Why twelve");
    expect(bodyOf()?.textContent).toContain("Longer than send log");
    expect(bodyOf()?.textContent).toContain("recordForm.infoMet");
    expect(bodyOf()?.querySelector('[aria-hidden="true"]')?.textContent).toBe("✔");
  });

  it("names the opened popover after the field", async () => {
    rowsForm();
    await press(infoButton());
    expect(bodyOf()?.getAttribute("role")).toBe("dialog");
    expect(bodyOf()?.getAttribute("aria-label")).toBe("recordForm.infoOf");
  });

  it("closes on Escape and gives the focus back to its button", async () => {
    rowsForm();
    await press(infoButton());
    await key(document.activeElement, "Escape");
    expect(bodyOf()).toBeNull();
    expect(document.activeElement).toBe(infoButton());
  });

  it("follows the values when info is a function", async () => {
    rowsForm();
    type(amount(), "3");
    await press(infoButton());
    expect(bodyOf()?.textContent).toContain("recordForm.infoUnmet");
  });

  it("turns to the alert tone while its field shows an error", async () => {
    rowsForm();
    expect(infoButton().getAttribute("data-part-alerted")).toBeNull();
    type(amount(), "");
    await press(submitButton());
    expect(infoButton().getAttribute("data-part-alerted")).toBe("true");
  });
});

describe("a field with info in a grid section", () => {
  it.each([
    ["a unit field", withUnits],
    ["a card field", cards],
    ["a row field", rowKind],
    ["a part field", part],
    ["a text field", text],
    ["a text field with suggestions", suggested],
  ])("puts the button on the label line of %s", (_name, field) => {
    mount([{ key: "s", fields: [field] }]);
    expect(labelLineOf(field.key).querySelector('[data-part="console-field-info"]')).not.toBeNull();
  });

  it("ignores info on a kind the framework draws, and keeps its id and label", () => {
    mount([{ key: "s", fields: [ignored] }]);
    expect(host?.querySelector('[data-part="console-field-info"]')).toBeNull();
    const input = fieldOf("name").querySelector("input") as HTMLInputElement;
    expect(fieldOf("name").querySelector("label")?.htmlFor).toBe(input.id);
  });

  it("does not draw a second button where the label line is hidden", () => {
    mount([{ key: "s", fields: [{ ...withUnits, labelHidden: true }] }]);
    expect(host?.querySelectorAll('[data-part="console-field-info"]')).toHaveLength(0);
  });
});

describe("a disabled field with info", () => {
  it("keeps its button usable in a settings row and opens on a press", async () => {
    mount([{ key: "s", rows: true, fields: [{ ...keep, disabled: true }] }]);
    expect(infoButton().disabled).toBe(false);
    expect(infoButton().matches(":disabled")).toBe(false);
    await press(infoButton());
    expect(infoButton().getAttribute("aria-expanded")).toBe("true");
    expect(bodyOf()?.textContent).toContain("Why twelve");
  });

  it("has its button disabled with the field on a label line outside a settings row (the wrapper is a disabled fieldset)", async () => {
    mount([{ key: "s", fields: [{ ...withUnits, disabled: true }] }]);
    expect(infoButton().closest("fieldset")?.disabled).toBe(true);
    expect(infoButton().matches(":disabled")).toBe(true);
    await press(infoButton());
    expect(bodyOf()).toBeNull();
  });
});

describe("an info that says nothing", () => {
  it.each([
    ["no text and no checks", {}],
    ["no text and empty checks", { checks: [] }],
  ])("draws no button for %s, in a row or on a label line", (_name, info) => {
    mount([{ key: "r", rows: true, fields: [{ ...keep, info }] }, { key: "g", fields: [{ ...withUnits, info }] }]);
    expect(host?.querySelector('[data-part="console-field-info"]')).toBeNull();
    const name = host?.querySelector('[data-slot="console-setting-row-name"]') as HTMLElement;
    expect([...name.children].map((child) => child.tagName)).toEqual(["LABEL"]);
  });
});

describe("two checks with one label", () => {
  it("draws both", async () => {
    mount([{ key: "s", rows: true, fields: [{ ...keep, info: { checks: [{ label: "Same", state: "met" }, { label: "Same", state: "unmet" }] } }] }]);
    await press(infoButton());
    expect(bodyOf()?.querySelectorAll("li")).toHaveLength(2);
  });
});

describe("default: fields without info", () => {
  const before = (sections: RecordFormProps["sections"]) => {
    mount(sections);
    return {
      html: fieldsHtml(),
      ids: [...(host?.querySelectorAll("input[id]") ?? [])].map((input) => `${input.id}|${(input.ownerDocument.querySelector(`label[for="${CSS.escape(input.id)}"]`) as HTMLElement | null)?.textContent}`),
    };
  };
  const fieldsHtml = () => [...(host?.querySelectorAll("[data-record-field]") ?? [])].map((node) => node.innerHTML).join("\n");

  it("draws no button, no extra attribute and keeps each input's id and label in a grid", () => {
    const { html, ids } = before([{ key: "s", fields: gridKinds }]);
    expect(host?.querySelector('[data-part="console-field-info"]')).toBeNull();
    expect(html).not.toContain("console-field-info");
    expect(ids.length).toBeGreaterThan(0);
    for (const entry of ids) expect(entry.split("|")[1]).not.toBe("undefined");
    expect((fieldOf("n").querySelector("input") as HTMLInputElement).id).not.toBe("");
    expect((fieldOf("s").querySelector("input") as HTMLInputElement).id).not.toBe("");
    expect(fieldOf("n").querySelector("label")?.htmlFor).toBe((fieldOf("n").querySelector("input") as HTMLInputElement).id);
  });

  it("draws no button in a settings row of a field without info", () => {
    mount([{ key: "s", rows: true, fields: [{ ...keep, info: undefined }] }]);
    expect(host?.querySelector('[data-part="console-field-info"]')).toBeNull();
    const name = host?.querySelector('[data-slot="console-setting-row-name"]') as HTMLElement;
    expect([...name.children].map((child) => child.tagName)).toEqual(["LABEL"]);
    expect(name.querySelector("label")?.htmlFor).toBe(amount().id);
  });
});
