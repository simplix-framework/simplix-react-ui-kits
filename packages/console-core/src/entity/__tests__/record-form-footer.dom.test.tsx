import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ConfirmDialog, RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordForm, SettingsForm, type RecordFormProps } from "../record-form";
import { formStatusCountStyle, formStickyStyle } from "../record-form.style";

/**
 * The footer of a record form: `footer: "sticky"` wraps the form in a slot that holds the Save
 * area at the bottom, `submitWhen: "changed"` holds Save until a value changed and while a live
 * error stands, `submitDisabled` holds it for the screen's reason, and a line beside Save says
 * which. A form using none of them draws today's footer.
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

// The name is filled in and nothing else is required, so no required field holds the submit.
const name = { kind: "text", key: "name", label: "Name", value: "Ada" } as const;
const keep = { kind: "number", key: "keep", label: "Keep", value: 12, min: 1, max: 36, unit: "months" } as const;
const sections: RecordFormProps["sections"] = [{ key: "s", fields: [name, keep] }];
const shortKeep: NonNullable<RecordFormProps["fieldErrors"]> = (values) => ({
  keep: Number(values.keep) < 10 ? "Too short" : undefined,
  ghost: "Never drawn",
});

const onSubmit = vi.fn();

beforeEach(() => onSubmit.mockClear());

function render(node: ReturnType<typeof createElement>) {
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: node }) })));
}

function mount(props: Partial<RecordFormProps> = {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  draw(props);
}

function draw(props: Partial<RecordFormProps>) {
  render(createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections, onSubmit, ...props }));
}

const amount = () => host?.querySelector('[data-record-field="keep"] input') as HTMLInputElement;
const save = () => host?.querySelector('button[type="submit"]') as HTMLButtonElement;
const status = () => host?.querySelector('[data-slot="console-form-status"]') as HTMLElement;
const actions = () => host?.querySelector('[data-part="crud-form-actions"]') as HTMLElement;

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

describe("a save that asks the reader something first", () => {
  it("keeps its own word while the question stands open, and says that it saves once it is answered", async () => {
    let answered = () => {};
    let saved = () => {};
    const asking = vi.fn(async () => {
      await new Promise<void>((done) => (answered = done));
      await new Promise<void>((done) => (saved = done));
    });
    const question = (open: boolean) =>
      render(
        createElement("div", null, createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections, onSubmit: asking }), createElement(ConfirmDialog, { open, onOpenChange: () => {}, title: "Save it?", onConfirm: () => {} })),
      );
    mount();
    question(false);
    await press(save());
    expect(save().textContent).toContain("recordForm.saving");
    question(true);
    expect(save().textContent).toBe("Save");
    expect(save().disabled).toBe(true);
    question(false);
    await act(async () => answered());
    expect(save().textContent).toContain("recordForm.saving");
    await act(async () => saved());
    expect(save().textContent).toBe("Save");
    expect(save().disabled).toBe(false);
  });
});

describe("submitWhen changed", () => {
  it("holds Save on open, releases it on a change and submits", async () => {
    mount({ submitWhen: "changed" });
    expect(save().disabled).toBe(true);
    await press(save());
    expect(onSubmit).not.toHaveBeenCalled();
    type(amount(), "6");
    expect(save().disabled).toBe(false);
    expect(status().textContent).toBe("recordForm.changeCount");
    await press(save());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("holds Save again once a change is undone", async () => {
    mount({ submitWhen: "changed" });
    type(amount(), "6");
    type(amount(), "12");
    expect(save().disabled).toBe(true);
    await press(save());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(status().textContent).toBe("");
  });

  it("holds Save while a live error stands and says so as a button to it", async () => {
    mount({ submitWhen: "changed", fieldErrors: shortKeep });
    type(amount(), "6");
    expect(save().disabled).toBe(true);
    expect(status().getAttribute("data-alert")).toBe("true");
    // Only the error of the drawn field counts: the message for `ghost` is not one a reader can fix.
    expect(status().textContent).toBe("recordForm.errorCount");
    await press(status().querySelector("button"));
    await nextFrame();
    expect(document.activeElement).toBe(amount());
    type(amount(), "20");
    expect(save().disabled).toBe(false);
    expect(status().getAttribute("data-alert")).toBeNull();
  });

  it("draws no error line for a message that no drawn field holds", () => {
    mount({ submitWhen: "changed", fieldErrors: () => ({ ghost: "Never drawn" }) });
    type(amount(), "6");
    expect(save().disabled).toBe(false);
    expect(status().querySelector("button")).toBeNull();
    expect(status().textContent).toBe("recordForm.changeCount");
  });
});

describe("the error count button and a folded section", () => {
  const span = { kind: "number", key: "span", label: "Span", value: 12, units: { key: "spanUnit", value: "MONTH", options: [{ value: "MONTH", label: "months", min: 1, max: 36 }, { value: "YEAR", label: "years", min: 1, max: 3 }] } } as const;
  const folded: RecordFormProps["sections"] = [
    { key: "a", title: "A", foldable: true, fields: [name, span] },
    { key: "b", title: "B", foldable: true, fields: [{ kind: "text", key: "other", label: "Other", value: "" }] },
  ];
  const shortSpan: NonNullable<RecordFormProps["fieldErrors"]> = (values) => ({ span: Number(values.span) < 10 ? "Too short" : undefined });
  const headOf = (key: string) => host?.querySelector(`[data-record-section="${key}"] button[aria-expanded]`) as HTMLButtonElement;

  it("opens the section and focuses the amount, not the unit select", async () => {
    mount({ sections: folded, foldAll: true, submitWhen: "changed", fieldErrors: shortSpan });
    type(host?.querySelector('[data-record-field="span"] input') as HTMLInputElement, "6");
    await press([...(host?.querySelectorAll("button") ?? [])].find((one) => one.getAttribute("aria-label") === "recordForm.closeAll"));
    expect(headOf("a").getAttribute("aria-expanded")).toBe("false");
    await press(status().querySelector("button"));
    await nextFrame();
    expect(headOf("a").getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(host?.querySelector('[data-record-field="span"] input'));
  });

  it("draws the count in the destructive tone", () => {
    expect(formStatusCountStyle.base).toContain("text-destructive");
    mount({ submitWhen: "changed", fieldErrors: shortKeep });
    type(amount(), "6");
    expect(status().querySelector("button")?.getAttribute("data-part")).toBe("console-form-status-count");
  });
});

describe("submitDisabled", () => {
  it("holds Save with the screen's reason, and releases it when the reason goes", async () => {
    mount({ submitDisabled: "Cancel the reservation first" });
    expect(save().disabled).toBe(true);
    expect(status().textContent).toBe("Cancel the reservation first");
    await press(save());
    expect(onSubmit).not.toHaveBeenCalled();
    draw({ submitDisabled: undefined });
    expect(save().disabled).toBe(false);
    await press(save());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("shows the live error over the reason", () => {
    mount({ submitDisabled: "Cancel the reservation first", submitWhen: "changed", fieldErrors: shortKeep });
    type(amount(), "6");
    expect(status().textContent).toBe("recordForm.errorCount");
  });
});

describe("footer", () => {
  it("sticky: wraps the form in the sticky slot; inline does not", () => {
    mount({ footer: "sticky" });
    expect(host?.querySelector('[data-slot="console-form-sticky"] > form [data-crud-slot="footer"]')).not.toBeNull();
    act(() => root?.unmount());
    host?.remove();
    mount({ footer: "inline" });
    expect(host?.querySelector('[data-slot="console-form-sticky"]')).toBeNull();
  });

  it("sticky: leaves room under the footer for a field the keyboard reaches", () => {
    // jsdom lays nothing out, so the declaration is asserted; the browser check confirms the scroll.
    expect(formStickyStyle.base).toContain("[&_[data-crud-slot=body]_*]:scroll-mb-16");
  });

  it("a stepped form ignores all three", () => {
    mount({
      footer: "sticky",
      submitWhen: "changed",
      submitDisabled: "Reason",
      steps: {},
      sections: [{ key: "a", title: "A", fields: [name] }, { key: "b", title: "B", fields: [keep] }],
    });
    expect(host?.querySelector('[data-slot="console-form-sticky"]')).toBeNull();
    expect(host?.querySelector('[data-slot="console-form-status"]')).toBeNull();
    expect(save().disabled).toBe(false);
  });
});

describe("default", () => {
  it("with none of the props the footer is today's", async () => {
    mount({});
    expect(save().disabled).toBe(false);
    expect(host?.querySelector('[data-slot="console-form-status"], [data-slot="console-form-sticky"]')).toBeNull();
    expect(actions().getAttribute("data-part-spread")).toBe("false");
    // Today's Save: enabled with nothing changed, and it submits.
    await press(save());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("with a cancel the footer ends with the commit and the cancel, joined, and draws no line", () => {
    mount({ onCancel: () => undefined });
    expect(host?.querySelector('[data-slot="console-form-status"]')).toBeNull();
    const buttons = Array.from(actions().querySelectorAll("button"));
    // The standard group: the commit, then the way out, side by side at the end.
    expect(buttons.map((button) => button.getAttribute("data-part-tone"))).toEqual(["confirm", "plain"]);
    expect(buttons[0]?.parentElement).toBe(buttons[1]?.parentElement);
    expect(buttons[1]?.textContent).toBe("common.cancel");
  });

  it("SettingsForm still holds Save until a change and draws none of the new parts", () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    render(createElement(SettingsForm, { sections, onSave: () => undefined }));
    const settingsSave = () => Array.from(host?.querySelectorAll("button") ?? []).find((button) => button.textContent === "common.save") as HTMLButtonElement;
    expect(settingsSave().disabled).toBe(true);
    type(amount(), "6");
    expect(settingsSave().disabled).toBe(false);
    expect(host.querySelector('[data-slot="console-form-status"], [data-slot="console-form-sticky"]')).toBeNull();
  });
});
