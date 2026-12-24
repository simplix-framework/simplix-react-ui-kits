import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * A form that ends in two ways: `submitAlso` stands plain before the submit, passes the submit's
 * checks, sends through its own `onSubmit` and is held with the submit while either runs.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

const router: RouterAdapter = {
  navigate: () => undefined,
  getSearchParams: () => new URLSearchParams(),
  setSearchParams: () => undefined,
  useCurrentPath: () => "/visits",
  useBlocker: () => undefined,
};

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    run(0);
    return 0;
  });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

const onSubmit = vi.fn<(values: Readonly<Record<string, unknown>>) => void | Promise<unknown>>();
const saveOnly = vi.fn<(values: Readonly<Record<string, unknown>>) => void | Promise<unknown>>();
beforeEach(() => {
  onSubmit.mockReset();
  saveOnly.mockReset();
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  vi.restoreAllMocks();
});

const purpose = { kind: "text", key: "purpose", label: "Purpose", value: "Audit", required: true } as const;
const place = { kind: "text", key: "place", label: "Place", value: "" } as const;
const sections: RecordFormProps["sections"] = [{ key: "a", title: "A", fields: [purpose] }, { key: "b", title: "B", fields: [place] }];

function mount(props: Partial<RecordFormProps> = {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const form = createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections, onSubmit, submitAlso: { label: "Save only", onSubmit: saveOnly }, ...props });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: form }) })));
}

const footer = () => [...(host?.querySelectorAll<HTMLButtonElement>('[data-part="crud-form-actions"] button') ?? [])];
const words = () => footer().map((one) => one.getAttribute("aria-label") ?? one.textContent);
const button = (label: string) => footer().find((one) => one.textContent?.includes(label))!;
const input = (key: string) => host?.querySelector(`[data-record-field="${key}"] input`) as HTMLInputElement;

async function press(target: Element | null | undefined) {
  await act(async () => (target as HTMLElement).click());
}

function type(field: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** A send answered by hand. */
function heldSend() {
  let settle: { ok: () => void; refuse: (error: unknown) => void } = { ok: () => undefined, refuse: () => undefined };
  const sent = new Promise<unknown>((resolve, reject) => (settle = { ok: () => resolve(undefined), refuse: reject }));
  return { sent, ok: () => act(async () => settle.ok()), refuse: (error: unknown) => act(async () => settle.refuse(error)) };
}

describe("a second way to finish a form", () => {
  it("stands plain directly before the submit, and is absent where none is given", () => {
    mount({ onCancel: () => undefined });
    expect(words()).toEqual(["Save only", "Send", "common.cancel"]);
    expect(button("Save only").getAttribute("data-part-tone")).toBe("plain");
    act(() => root?.unmount());
    host?.remove();
    mount({ submitAlso: undefined });
    expect(words()).toEqual(["Send"]);
  });

  it("sends the values through its own onSubmit, never through the form's", async () => {
    mount();
    type(input("place"), "Hall");
    await press(button("Save only"));
    expect(saveOnly).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ purpose: "Audit", place: "Hall" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("marks a required field left empty and sends nothing, as the submit does", async () => {
    mount();
    type(input("purpose"), "");
    await press(button("Save only"));
    expect(saveOnly).not.toHaveBeenCalled();
    expect(input("purpose").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(input("purpose"));
  });

  it("sends nothing while a message of the screen's own check stands, as the submit does", async () => {
    mount({ fieldErrors: (values) => ({ place: values.place === "Roof" ? "Closed" : undefined }) });
    type(input("place"), "Roof");
    await press(button("Send"));
    await press(button("Save only"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(saveOnly).not.toHaveBeenCalled();
  });

  it("is held for the screen's reason and until a value changed, with the submit", () => {
    mount({ submitDisabled: "Reserved" });
    expect([button("Save only").disabled, button("Send").disabled]).toEqual([true, true]);
    act(() => root?.unmount());
    host?.remove();
    mount({ submitWhen: "changed" });
    expect([button("Save only").disabled, button("Send").disabled]).toEqual([true, true]);
    type(input("place"), "Hall");
    expect([button("Save only").disabled, button("Send").disabled]).toEqual([false, false]);
  });

  it("holds both while it runs, with the busy word on itself, and releases both after", async () => {
    const send = heldSend();
    saveOnly.mockReturnValue(send.sent);
    mount({ runningLabel: "Sending" });
    await press(button("Save only"));
    expect(words()).toEqual(["recordForm.saving", "Send"]);
    expect(footer().map((one) => one.disabled)).toEqual([true, true]);
    await send.ok();
    expect(words()).toEqual(["Save only", "Send"]);
    expect(footer().map((one) => one.disabled)).toEqual([false, false]);
  });

  it("is held while the submit runs, whose busy word is its own", async () => {
    const send = heldSend();
    onSubmit.mockReturnValue(send.sent);
    mount({ runningLabel: "Sending" });
    await press(button("Send"));
    expect(words()).toEqual(["Save only", "Sending"]);
    expect(footer().map((one) => one.disabled)).toEqual([true, true]);
    await send.ok();
  });

  it("tells a refusal as the submit's is told", async () => {
    const send = heldSend();
    saveOnly.mockReturnValue(send.sent);
    mount();
    await press(button("Save only"));
    await send.refuse(Object.assign(new Error("Validation failed"), { status: 400, errors: [{ field: "place", message: "Closed that day" }] }));
    expect(host?.textContent).toContain("Closed that day");
    expect(button("Save only").disabled).toBe(false);
  });

  it("leaves Enter to the submit, and Enter sends nothing while it runs", async () => {
    mount();
    const form = host?.querySelector("form") as HTMLFormElement;
    // The browser's own rule: Enter presses the form's first submit button.
    const first = [...form.querySelectorAll<HTMLButtonElement>("button")].find((one) => one.type === "submit");
    expect(first?.textContent).toBe("Send");
    const send = heldSend();
    saveOnly.mockReturnValue(send.sent);
    await press(button("Save only"));
    act(() => void form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(onSubmit).not.toHaveBeenCalled();
    await send.ok();
    act(() => void form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("is drawn on the review of a stepped form alone", async () => {
    mount({ steps: {} });
    expect(words()).not.toContain("Save only");
    await press(button("recordForm.next"));
    await press(button("recordForm.next"));
    expect(words()).toEqual(["recordForm.back", "Save only", "Send"]);
  });

  it("goes into the menu of a footer too narrow for the group, and a field it cannot go on without keeps the focus", async () => {
    const width = (el: Element): number => (el.matches("[data-slot=action-bar-group]") ? [...el.children].reduce((sum, one) => sum + width(one), 0) : el.matches("button") ? 90 : 0);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
      return width(this);
    });
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(240);
    // The form takes the focus in the next frame, as a browser gives it: the menu has shut by then, and
    // while it is open it lets no focus out.
    const nextFrame = vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((run) => setTimeout(() => run(0), 16) as unknown as number);
    mount({ onCancel: () => undefined });
    expect(words()).toEqual(["common.moreActions", "Send", "common.cancel"]);
    type(input("purpose"), "");
    act(() => {
      footer()[0]!.focus();
      footer()[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    const item = document.querySelector('[role="menuitem"]');
    expect(item?.textContent).toBe("Save only");
    await press(item);
    await act(async () => void (await new Promise((done) => setTimeout(done, 60))));
    expect(document.querySelector('[role="menuitem"]')).toBeNull();
    expect(saveOnly).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input("purpose"));
    nextFrame.mockRestore();
  });
});
