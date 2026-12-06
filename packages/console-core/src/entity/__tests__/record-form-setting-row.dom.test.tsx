import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { settingRowCoversStyle, settingRowFactsStyle, settingRowInputStyle } from "../record-form-setting-row.style";
import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * A section with `rows` draws each field as a settings row: the name and its facts, what it covers
 * and the input, the name bound to the input and the facts and covers describing it.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("CSS", { escape: (value: string) => value });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const sections: RecordFormProps["sections"] = [
  {
    key: "visitor",
    title: "Visitors",
    foldable: true,
    rows: true,
    fields: [
      { kind: "number", key: "keep", label: "Visitor records", value: 12, unit: "months", min: 1, max: 36, row: { facts: [{ label: "From", value: "End of last visit" }], covers: ["Profile", "Visits"] } },
      { kind: "switch", key: "notify", label: "Notify", value: false, row: { covers: ["Mail"] } },
      { kind: "text", key: "note", label: "Note", value: "", shownWhen: { field: "notify", is: [true] } },
    ],
  },
  {
    key: "plain",
    title: "Plain",
    fields: [
      { kind: "number", key: "count", label: "Count", value: 1, row: { covers: ["Ignored"] } },
      { kind: "text", key: "city", label: "City", value: "", suggestions: ["Seoul", "Busan"] },
    ],
  },
];

function mount() {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Settings", submitLabel: "Save", sections }) })));
}

const rows = () => [...(host?.querySelectorAll<HTMLElement>('[data-slot="console-setting-row"]') ?? [])];
const amountOf = (row: HTMLElement) => row.querySelector("input") as HTMLInputElement;
const switchOf = (row: HTMLElement) => row.querySelector('[role="switch"]');
const sectionOf = (title: string) => [...(host?.querySelectorAll<HTMLElement>("[data-record-section], section") ?? [])].find((one) => one.textContent?.includes(title)) as HTMLElement;
const foldBody = (key: string) => host?.querySelector(`[data-record-section="${key}"] [role="region"]`) as HTMLElement;
const head = (key: string) => host?.querySelector(`[data-record-section="${key}"] button[aria-expanded]`);
const tabbable = () =>
  [...(host?.querySelectorAll<HTMLElement>("input, button, select, textarea, [tabindex]") ?? [])].filter(
    (one) => !one.hasAttribute("disabled") && one.tabIndex >= 0 && !one.closest("[hidden]") && !one.closest("[inert]"),
  );

async function press(button: Element | null | undefined) {
  await act(async () => (button as HTMLElement).click());
  await act(async () => void (await Promise.resolve()));
}

describe("a section of a RecordForm with rows", () => {
  it("draws one row per drawn field, its name bound to the input", () => {
    mount();
    expect(rows()).toHaveLength(2);
    expect(rows()[0].querySelector("label")?.htmlFor).toBe(amountOf(rows()[0]).id);
  });

  it("lists what a row covers and describes the input by it and by the facts", () => {
    mount();
    expect([...rows()[0].querySelectorAll('[data-slot="console-setting-row-covers"] li')].map((li) => li.textContent)).toEqual(["Profile", "Visits"]);
    const said = (amountOf(rows()[0]).getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
    expect(said).toContain("End of last visit");
    expect(said).toContain("Visits");
  });

  it("hides the visible name of a kind it cannot bind and keeps the field's own name", () => {
    mount();
    expect(rows()[1].querySelector('[data-slot="console-setting-row-name"] > [aria-hidden="true"]')?.textContent).toBe("Notify");
    expect(rows()[1].querySelector("fieldset")?.getAttribute("aria-label")).toBe("Notify");
  });

  it("draws a row once shownWhen shows its field", async () => {
    mount();
    await press(switchOf(rows()[1]));
    expect(rows()).toHaveLength(3);
  });

  it("runs a rows section edge to edge inside its fold", () => {
    mount();
    expect(foldBody("visitor").getAttribute("data-rows")).toBe("true");
    expect(foldBody("visitor").querySelector('[data-part="console-form-fold-fields"]')).toBeNull();
  });

  it("keeps the fold's behaviour: folded rows leave the tab order", async () => {
    mount();
    await press(head("visitor"));
    expect(tabbable()).not.toContain(amountOf(rows()[0]));
  });

  it("default: keeps a section without rows as it was", () => {
    mount();
    const section = sectionOf("Plain");
    expect(section.querySelector('[data-record-field="count"]')).not.toBeNull();
    expect(section.querySelector('[data-slot="console-setting-row"]')).toBeNull();
    expect(section.textContent).not.toContain("Ignored");
  });

  it("default: a suggested text field outside rows keeps its id, which its label points at", () => {
    mount();
    const input = sectionOf("Plain").querySelector('[data-record-field="city"] input') as HTMLInputElement;
    expect(input.id).not.toBe("");
    expect(sectionOf("Plain").querySelector<HTMLLabelElement>('[data-record-field="city"] label')?.htmlFor).toBe(input.id);
  });

  it("declares the covers under the name and the input beside them from a medium frame", () => {
    // jsdom has no layout and the classes live in the generated stylesheet, so the declared placement is asserted.
    expect(settingRowCoversStyle.base).toContain("@xl:col-start-1");
    expect(settingRowInputStyle.base).toContain("@xl:col-start-2");
    expect(settingRowInputStyle.base).toContain("@xl:row-span-2");
  });

  it("declares an input column the field fills, its control at the end and a number box of four digits", () => {
    // The field fills the column, so its width is the column's in every row and not its hint's.
    expect(settingRowInputStyle.base).toContain("[&>*]:min-w-0");
    expect(settingRowInputStyle.base).toContain("[&>*]:flex-1");
    // From a wide frame the controls line up on the column's end.
    expect(settingRowInputStyle.base).toContain("@3xl:[&_[data-slot=field-wrapper]]:items-end");
    expect(settingRowInputStyle.base).toContain("[&_[data-slot=number-input-field]]:min-w-10");
  });

  it("declares a fact's caption that keeps its width beside a value that wraps", () => {
    expect(settingRowFactsStyle.base).toContain("[&_dt]:shrink-0");
    expect(settingRowFactsStyle.base).toContain("[&_dd]:min-w-0");
  });
});
