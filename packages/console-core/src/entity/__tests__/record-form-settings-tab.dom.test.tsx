import { act, createElement, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { TargetBar } from "../../screen/target-bar";
import { RecordForm, type RecordFormProps } from "../record-form";
import type { RecordFormField, RecordFormSection, RecordFieldNotice } from "../record-form-types";

/**
 * The nine additions composed the way a settings tab draws them: a plain overview section with
 * badges and two target bars, a template section with an action and a card choice, and two foldable
 * sections of settings rows (units, info, refused out-of-range amounts, a reserved mark), inside a
 * form with change marks, fold-all, a sticky footer that waits for a change, live errors and
 * notices, and a `derive` that converts an amount on a unit change and writes the template.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

const router: RouterAdapter = {
  navigate: () => undefined,
  getSearchParams: () => new URLSearchParams(),
  setSearchParams: () => undefined,
  useCurrentPath: () => "/retention",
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

type Values = Readonly<Record<string, unknown>>;

const SAVED = { keep: 12, keepUnit: "MONTH", log: 24, device: 6, template: "UNIFIED" } as const;
const TEMPLATES: Record<string, Values> = {
  UNIFIED: { keep: 12, keepUnit: "MONTH", log: 24, device: 6 },
  PIPA: { keep: 6, keepUnit: "MONTH", log: 12, device: 3 },
};
const onSources = vi.fn();
const onSubmit = vi.fn();

const days = (values: Values, key: "keep" | "log") => {
  const amount = Number(values[key] ?? 0);
  return key === "keep" && values.keepUnit === "DAY" ? amount : amount * 30;
};
const templateOf = (values: Values) => {
  const months = values.keepUnit === "DAY" ? Number(values.keep) / 30 : Number(values.keep);
  const match = Object.entries(TEMPLATES).find(([, one]) => one.keep === months && one.log === values.log && one.device === values.device);
  return match ? match[0] : "CUSTOM";
};

/** The two bars of the overview: what is typed against what is in force. */
function overview(values: Values, full: boolean): ReactNode {
  const rows = (["keep", "log"] as const).map((key) => {
    const changed = days(values, key) !== days(SAVED, key);
    return {
      key,
      label: key,
      value: days(values, key),
      target: days(SAVED, key),
      ...(full ? { tone: changed ? ("changed" as const) : undefined } : {}),
      ...(full ? { valueText: changed ? { from: `${days(SAVED, key)}d`, to: `${days(values, key)}d`, delta: `${Math.abs(days(values, key) - days(SAVED, key))}d`, direction: days(values, key) > days(SAVED, key) ? ("up" as const) : ("down" as const) } : `${days(values, key)}d` } : {}),
    };
  });
  return createElement(TargetBar, { rows, max: 1095, ...(full ? { reading: "comparison" as const, layout: "inline" as const, legend: { value: "Entered", target: "In force", changed: "Changed" } } : {}) });
}

const keepField = (info: boolean): RecordFormField => ({
  kind: "number",
  key: "keep",
  label: "Visitor record",
  value: SAVED.keep,
  outOfRange: "refuse",
  units: {
    key: "keepUnit",
    value: SAVED.keepUnit,
    options: [
      { value: "DAY", label: "days", min: 1, max: 1095 },
      { value: "MONTH", label: "months", min: 1, max: 36 },
    ],
  },
  row: { facts: [{ label: "From", value: "Last visit" }], covers: ["Profile", "Visits"] },
  ...(info ? { info: (values: Values) => ({ text: "Why twelve", checks: [{ label: "Longer than send log", state: Number(values.keep) >= 12 ? ("met" as const) : ("unmet" as const) }] }) } : {}),
});

function sectionsOf(live: Values, full: boolean): RecordFormSection[] {
  const period = (key: string, label: string, value: number, extra: Partial<RecordFormField> = {}): RecordFormField =>
    ({ kind: "number", key, label, value, unit: "months", min: 1, max: 60, ...(full ? { row: { covers: ["Logs"] }, outOfRange: "refuse", info: { text: `About ${label}` } } : {}), ...extra }) as RecordFormField;
  return [
    {
      key: "overview",
      title: "Overview",
      ...(full ? { badges: () => [{ label: "Unified in force", tone: "neutral" as const }] } : {}),
      fields: [{ kind: "part", key: "overview", label: "Overview", labelHidden: true, ...(full ? { changeMark: false as const } : {}), render: ({ values }) => overview(values, full) }],
    },
    {
      key: "template",
      title: "Template",
      ...(full ? { action: { label: "View sources", onClick: onSources } } : {}),
      fields: [
        {
          kind: "radio",
          cards: true,
          key: "template",
          label: "Template",
          labelHidden: true,
          value: SAVED.template,
          ...(full ? { changeMark: false as const } : {}),
          options: [
            { value: "UNIFIED", label: "Unified", description: "Our own standard", ...(full ? { badge: { label: "Default", tone: "neutral" as const } } : {}) },
            { value: "PIPA", label: "Act", description: "The act" },
            { value: "CUSTOM", label: "Custom", description: "Your own values", ...(full ? { disabled: live.template !== "CUSTOM" } : {}) },
          ],
        },
      ],
    },
    {
      key: "visitor",
      title: "Visitor",
      foldable: true,
      ...(full ? { rows: true, badges: ({ changed, errors }) => [...(changed.length ? [{ label: `Changed ${changed.length}`, tone: "info" as const }] : []), ...(errors.length ? [{ label: `Errors ${errors.length}`, tone: "danger" as const }] : [])] } : {}),
      fields: [full ? keepField(true) : ({ kind: "number", key: "keep", label: "Visitor record", value: SAVED.keep, unit: "months", min: 1, max: 36 } as RecordFormField), period("log", "Access log", SAVED.log)],
    },
    {
      key: "device",
      title: "Device",
      foldable: true,
      ...(full ? { rows: true } : {}),
      fields: [
        period("device", "Device record", SAVED.device, full ? { changeMark: "reserved" } : {}),
        period("fixed", "Fixed record", 5, { disabled: "Set by law" }),
      ],
    },
  ];
}

const rangeNotices = (values: Values): Record<string, RecordFieldNotice> => (Number(values.log) < 12 ? { log: { text: "Below the legal minimum", tone: "warning" } } : {});
const linkedErrors = (values: Values): Record<string, string | undefined> => ({ log: Number(values.log) > 0 && Number(values.log) < Number(values.device) ? "Shorter than the device record" : undefined });
const derive: NonNullable<RecordFormProps["derive"]> = (values, changed) => {
  if (changed === "template") return TEMPLATES[String(values.template)];
  if (changed === "keepUnit") return { keep: values.keepUnit === "DAY" ? Number(values.keep) * 30 : Number(values.keep) / 30 };
  return { template: templateOf(values) };
};

function Screen({ full }: { readonly full: boolean }) {
  const [live, setLive] = useState<Values>(SAVED);
  const extra: Partial<RecordFormProps> = full
    ? { markChanges: true, foldAll: true, footer: "sticky", submitWhen: "changed", fieldErrors: linkedErrors, fieldNotices: rangeNotices, derive, onValuesChange: setLive }
    : { derive, onValuesChange: setLive };
  return createElement(RecordForm, { title: "Retention", submitLabel: "Save", sections: sectionsOf(live, full), onSubmit, ...extra });
}

function mount(full = true) {
  onSources.mockClear();
  onSubmit.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const screen = createElement(Screen, { full });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: screen }) })));
}

const fieldOf = (key: string) => host?.querySelector(`[data-record-field="${key}"]`) as HTMLElement;
const amountOf = (key: string) => fieldOf(key).querySelector("input") as HTMLInputElement;
const trigger = (key: string) => fieldOf(key).querySelector('[role="combobox"]') as HTMLElement;
const rowOf = (key: string) => fieldOf(key).closest('[data-slot="console-setting-row"]') as HTMLElement;
const head = (key: string) => host?.querySelector(`[data-record-section="${key}"] button[aria-expanded]`) as HTMLButtonElement;
const save = () => host?.querySelector('button[type="submit"]') as HTMLButtonElement;
const status = () => host?.querySelector('[data-slot="console-form-status"]') as HTMLElement;
const titleLineOf = (title: string) => [...(host?.querySelectorAll("h3") ?? [])].find((one) => one.textContent?.includes(title))?.parentElement as HTMLElement;
const buttonNamed = (within: Element | null | undefined, text: string) => [...(within?.querySelectorAll("button") ?? [])].find((one) => (one.getAttribute("aria-label") ?? one.textContent)?.includes(text)) as HTMLButtonElement;
const cards = () => [...(host?.querySelectorAll<HTMLElement>('[data-slot="console-choice-card"]') ?? [])];
const radios = () => [...(fieldOf("template").querySelectorAll<HTMLElement>('[role="radio"]') ?? [])];
const barRow = (label: string) => [...(host?.querySelectorAll<HTMLElement>('[data-slot="console-target-row"]') ?? [])].find((one) => one.textContent?.includes(label)) as HTMLElement;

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

describe("the nine additions composed as a settings tab", () => {
  it("draws every addition in one form", () => {
    mount();
    for (const selector of [
      '[data-slot="console-target-legend"]',
      '[data-slot="console-choice-card-title"]',
      '[data-part="console-form-fold-all"]',
      '[data-slot="console-setting-row"]',
      '[data-part="console-field-info"]',
      '[data-slot="console-unit-number"]',
      '[data-slot="console-form-sticky"]',
    ])
      expect(host?.querySelector(selector), selector).not.toBeNull();
    // The plain overview section keeps its badge on the title line, the template section its action.
    expect(titleLineOf("Overview").textContent).toContain("Unified in force");
    expect(titleLineOf("Template").textContent).toContain("View sources");
    expect(save().disabled).toBe(true);
    // `layout: "inline"` and `reading: "comparison"` each have a mark of their own on the bars.
    expect(host?.querySelector('[data-slot="console-target-bars"]')?.getAttribute("data-layout")).toBe("inline");
    expect(barRow("keep").querySelector('[role="img"]')?.getAttribute("aria-label")).toBe("targetBar.comparison");
  });

  it("carries a unit change through derive, the mark, the fold badge and Save", async () => {
    mount();
    await choose(trigger("keep"), "days");
    expect(amountOf("keep").value).toBe("360");
    expect(rowOf("keep").getAttribute("data-mark")).toBe("changed");
    // An open section shows no badge; it appears in the folded header only.
    expect(head("visitor").textContent).not.toContain("Changed 1");
    await press(head("visitor"));
    expect(head("visitor").textContent).toContain("Changed 1");
    expect(save().disabled).toBe(false);
    expect(status().textContent).toBe("recordForm.changeCount");
  });

  it("leaves no change when the unit goes there and back", async () => {
    mount();
    await choose(trigger("keep"), "days");
    await choose(trigger("keep"), "months");
    expect(amountOf("keep").value).toBe("12");
    expect(rowOf("keep").hasAttribute("data-mark")).toBe(false);
    expect(save().disabled).toBe(true);
  });

  it("refuses an amount out of range at once and holds Save", () => {
    mount();
    type(amountOf("keep"), "40");
    // `refuse` keeps the typed value where the default would clamp it to 36.
    expect(amountOf("keep").value).toBe("40");
    expect(rowOf("keep").getAttribute("data-mark")).toBe("error");
    expect(save().disabled).toBe(true);
    expect(status().getAttribute("data-alert")).toBe("true");
  });

  it("shows the screen's live error and warning beside the fields and in the fold badge", async () => {
    mount();
    type(amountOf("log"), "8");
    expect(rowOf("log").textContent).toContain("Below the legal minimum");
    expect(save().disabled).toBe(false);
    type(amountOf("log"), "4");
    expect(rowOf("log").textContent).toContain("Shorter than the device record");
    expect(rowOf("log").getAttribute("data-mark")).toBe("error");
    expect(save().disabled).toBe(true);
    await press(head("visitor"));
    expect(head("visitor").textContent).toContain("Errors 1");
    type(amountOf("log"), "30");
    expect(save().disabled).toBe(false);
  });

  it("opens and folds the foldable sections together and leaves the plain ones", async () => {
    mount();
    await press(buttonNamed(host, "recordForm.closeAll"));
    expect([head("visitor"), head("device")].map((one) => one.getAttribute("aria-expanded"))).toEqual(["false", "false"]);
    expect(host?.textContent).toContain("Overview");
    expect(host?.textContent).toContain("Template");
    // The plain sections do not fold: only the two foldable ones carry a fold header.
    expect([...(host?.querySelectorAll("[data-record-section]") ?? [])].map((one) => one.getAttribute("data-record-section"))).toEqual(["visitor", "device"]);
    await press(buttonNamed(host, "recordForm.openAll"));
    expect([head("visitor"), head("device")].map((one) => one.getAttribute("aria-expanded"))).toEqual(["true", "true"]);
  });

  it("explains a field behind its info button, and keeps the button usable on a disabled field", async () => {
    mount();
    const button = rowOf("keep").querySelector('[data-part="console-field-info"]') as HTMLButtonElement;
    await press(button);
    const body = document.querySelector('[data-part="console-field-info-body"]');
    expect(body?.textContent).toContain("Why twelve");
    expect(body?.textContent).toContain("Longer than send log");
    // The fixed record is disabled, yet its row's info button still opens.
    const fixed = rowOf("fixed").querySelector('[data-part="console-field-info"]') as HTMLButtonElement;
    expect(amountOf("fixed").disabled).toBe(true);
    expect(fixed.disabled).toBe(false);
  });

  it("marks a reserved field as reserved and shows no previous value on it", () => {
    mount();
    type(amountOf("device"), "9");
    expect(rowOf("device").getAttribute("data-mark")).toBe("reserved");
    expect(rowOf("device").querySelector('[data-slot="console-field-previous"]')).toBeNull();
    // A field that is only changed shows its previous value.
    type(amountOf("log"), "30");
    expect(rowOf("log").getAttribute("data-mark")).toBe("changed");
    expect(rowOf("log").querySelector('[data-slot="console-field-previous"]')).not.toBeNull();
  });

  it("badges the default card, disables the custom card until the values are custom, and takes no change mark", async () => {
    mount();
    expect(cards()[0]?.textContent).toContain("Default");
    expect(radios()[2]?.hasAttribute("data-disabled")).toBe(true);
    await press(cards()[1]);
    // The template fills every item through derive, which changed the values but not the card's mark.
    expect(amountOf("keep").value).toBe("6");
    expect(amountOf("log").value).toBe("12");
    expect(radios()[2]?.hasAttribute("data-disabled")).toBe(true);
    expect(fieldOf("template").getAttribute("data-part")).not.toBe("console-record-field");
    expect(fieldOf("template").hasAttribute("data-part-mark")).toBe(false);
    // Typing a value of one's own makes the template custom, which opens the card.
    type(amountOf("keep"), "7");
    expect(radios()[2]?.hasAttribute("data-disabled")).toBe(false);
  });

  it("presses the template action without submitting the form", async () => {
    mount();
    await press(buttonNamed(titleLineOf("Template"), "View sources"));
    expect(onSources).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("draws the overview bars as a comparison that follows the form", () => {
    mount();
    expect(barRow("keep").hasAttribute("data-tone")).toBe(false);
    type(amountOf("log"), "30");
    expect(barRow("log").getAttribute("data-tone")).toBe("changed");
    expect(barRow("log").querySelector('[data-slot="console-target-delta"]')).not.toBeNull();
    expect(barRow("log").textContent).toContain("720d");
    expect(barRow("log").textContent).toContain("900d");
  });

  it("holds the footer in the sticky slot and submits once a change is made", async () => {
    mount();
    expect(host?.querySelector('[data-slot="console-form-sticky"] > form [data-crud-slot="footer"]')).not.toBeNull();
    type(amountOf("log"), "30");
    await press(save());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe("the same sections without any of the nine options", () => {
  it("draws none of the new slots, parts or attributes", async () => {
    mount(false);
    // The vacuous half: a default form must stay unmarked after the reader edits two values and folds a section.
    type(amountOf("keep"), "7");
    type(amountOf("log"), "30");
    await press(head("visitor"));
    expect(head("visitor").getAttribute("aria-expanded")).toBe("false");
    for (const selector of [
      '[data-slot="console-target-legend"]',
      '[data-slot="console-target-bars"]',
      '[data-slot="console-choice-card-title"]',
      '[data-part="console-form-fold-all"]',
      '[data-slot="console-form-fold-badges"]',
      '[data-slot="console-setting-row"]',
      '[data-slot="console-setting-rows"]',
      '[data-part="console-field-info"]',
      '[data-slot="console-unit-number"]',
      '[data-part="console-unit-select"]',
      '[data-slot="console-form-sticky"]',
      '[data-slot="console-form-status"]',
      '[data-slot="console-field-previous"]',
      '[data-part="console-record-field"]',
      '[data-mark]',
      '[data-part-mark]',
      '[data-slot="console-target-row"][data-tone]',
      '[data-slot="console-target-delta"]',
    ])
      expect(host?.querySelector(selector), selector).toBeNull();
    // No action beside the template title, no badge beside the overview title, no held Save.
    expect(titleLineOf("Template").querySelector("button")).toBeNull();
    expect(titleLineOf("Overview").querySelector('[data-slot="status-badge"]')).toBeNull();
    expect(radios().some((one) => one.hasAttribute("data-disabled"))).toBe(false);
    expect(save().disabled).toBe(false);
  });
});
