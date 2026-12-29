import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ActionDialog, type ActionDialogProps } from "../action-dialog";

/**
 * A decision on a record under a real React root and DOM: while the server answers the dialog holds
 * on its running word and refuses to close; a refusal stays inside it with what was typed; only a
 * success closes it. The same rule serves a decision with an input and one with none.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom has no layout, so it has no scrolling either.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

/** Mounts the dialog, open, and returns what it reported closing with. */
function mount(props: Omit<ActionDialogProps, "open" | "onOpenChange" | "title">) {
  const closed = vi.fn();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(ActionDialog, { ...props, title: "Revoke grant", open: true, onOpenChange: closed }) })));
  return closed;
}

const dialog = () => document.body.querySelector('[role="dialog"]') as HTMLElement;
const buttons = () => [...dialog().querySelectorAll("button")];
const named = (label: string) => buttons().find((button) => button.textContent?.includes(label)) as HTMLButtonElement;
const press = (button: HTMLButtonElement) => act(() => void button.click());

/** Lets a promise's continuation and the render it schedules run. */
const settle = () => act(async () => void (await Promise.resolve()));

/** Sets a text input's value the way typing does, so React's change handler runs. */
function type(input: HTMLInputElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const reasonField = [{ key: "reason", title: "Why", fields: [{ key: "reason", kind: "text" as const, label: "Reason", value: "" }] }];

describe("a decision with an input", () => {
  it("writes what one field decides for others, and hands every value over", async () => {
    const onSubmit = vi.fn().mockResolvedValue(1);
    const people = [{ key: "who", fields: [{ key: "all", kind: "tick" as const, label: "All" }, { key: "ada", kind: "tick" as const, label: "Ada" }, { key: "ben", kind: "tick" as const, label: "Ben" }] }];
    mount({ fields: people, derive: (values, changed) => (changed === "all" ? { ada: values.all, ben: values.all } : undefined), submit: { label: "Let out", onSubmit } });
    const box = (key: string) => dialog().querySelector(`[data-record-field="${key}"] [role="checkbox"]`) as HTMLButtonElement;
    press(box("all"));
    expect(box("ada").getAttribute("aria-checked")).toBe("true");
    press(box("ben"));
    expect(box("ada").getAttribute("aria-checked")).toBe("true");
    press(named("Let out"));
    await settle();
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ ada: true, ben: false }));
  });

  it("holds on its running word while the server answers, and refuses to close", async () => {
    let answer: (value: unknown) => void = () => undefined;
    const closed = mount({ fields: reasonField, submit: { label: "Revoke", runningLabel: "Revoking...", onSubmit: () => new Promise((accept) => (answer = accept)) } });
    press(named("Revoke"));
    expect(named("Revoking...")).toBeDefined();
    expect((named("Revoking...") as HTMLButtonElement).disabled).toBe(true);
    // No catalog is loaded here, so a label reads as its key.
    expect(named("common.cancel").disabled).toBe(true);
    expect(closed).not.toHaveBeenCalled();
    answer(1);
    await settle();
    expect(closed).toHaveBeenCalledWith(false);
  });

  it("stays open on a refusal with the typed reason and the server's words, and closes only on the retry that succeeds", async () => {
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error("Already revoked")).mockResolvedValueOnce(1);
    const closed = mount({ fields: reasonField, submit: { label: "Revoke", onSubmit } });
    type(dialog().querySelector("input") as HTMLInputElement, "Left the company");
    press(named("Revoke"));
    await settle();
    expect(closed).not.toHaveBeenCalled();
    expect(dialog().textContent).toContain("Already revoked");
    expect((dialog().querySelector("input") as HTMLInputElement).value).toBe("Left the company");
    expect(onSubmit).toHaveBeenLastCalledWith({ reason: "Left the company" });

    press(named("Revoke"));
    await settle();
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(dialog().textContent).not.toContain("Already revoked");
    expect(closed).toHaveBeenCalledWith(false);
  });

  it("leads the refusal with the action dialog's own key, not the form's 'save again' one", async () => {
    mount({ fields: reasonField, submit: { label: "Revoke", onSubmit: () => Promise.reject(new Error("Already revoked")) } });
    press(named("Revoke"));
    await settle();
    expect(dialog().textContent).toContain("actionDialog.refused");
    expect(dialog().textContent).not.toContain("recordForm.refused");
  });
});

describe("a refusal the screen read past", () => {
  const props = (refusalSettled: boolean, onSubmit: () => Promise<unknown>) => ({ title: "Confirm arrival", open: true, onOpenChange: () => undefined, fields: reasonField, refusalSettled, submit: { label: "Confirm", onSubmit } });
  const draw = (settled: boolean, onSubmit: () => Promise<unknown>) => act(() => root?.render(createElement(UIProvider, { children: createElement(ActionDialog, props(settled, onSubmit)) })));

  it("goes once what it was judged over has changed, and what was typed stays", async () => {
    const refused = () => Promise.reject(new Error("No grant covers the day"));
    mount({});
    draw(false, refused);
    type(dialog().querySelector("input") as HTMLInputElement, "Came early");
    press(named("Confirm"));
    await settle();
    draw(false, refused);
    expect(dialog().textContent).toContain("No grant covers the day");
    draw(true, refused);
    expect(dialog().textContent).not.toContain("No grant covers the day");
    expect((dialog().querySelector("input") as HTMLInputElement).value).toBe("Came early");
    // It is over, so a read that says the same again brings no old refusal back.
    draw(false, refused);
    expect(dialog().textContent).not.toContain("No grant covers the day");
  });

  it("leaves a refusal that marks a field with that field", async () => {
    const refused = () => Promise.reject(Object.assign(new Error("Validation failed"), { status: 400, errors: [{ field: "reason", message: "Say more" }] }));
    mount({});
    draw(false, refused);
    press(named("Confirm"));
    await settle();
    draw(true, refused);
    expect(dialog().textContent).toContain("Say more");
  });
});

describe("a decision refused over what was typed", () => {
  it("names the field once, goes to it, and drops the message when it changes", async () => {
    mount({ fields: reasonField, submit: { label: "Revoke", onSubmit: () => Promise.reject(Object.assign(new Error("Validation failed"), { status: 400, errors: [{ field: "reason", message: "Say more" }] })) } });
    type(dialog().querySelector("input") as HTMLInputElement, "x");
    press(named("Revoke"));
    await settle();
    await act(async () => void (await new Promise((done) => requestAnimationFrame(() => done(1)))));
    expect(dialog().querySelector("[data-record-refusal]")).toBeNull();
    expect(dialog().textContent).toContain("Say more");
    expect(document.activeElement).toBe(dialog().querySelector("input"));
    type(dialog().querySelector("input") as HTMLInputElement, "Left the company");
    expect(dialog().textContent).not.toContain("Say more");
  });

  it("says that a server it could not reach may have done it", async () => {
    mount({ submit: { label: "Reinstate", onSubmit: () => Promise.reject(new TypeError("Failed to fetch")) } });
    press(named("Reinstate"));
    await settle();
    expect(dialog().textContent).toContain("actionDialog.unconfirmed");
    expect(dialog().textContent).toContain("failure.unreachable");
    expect(dialog().textContent).not.toContain("Failed to fetch");
  });
});

describe("a decision with no input", () => {
  it("holds, then closes on success, as one with an input does", async () => {
    let answer: (value: unknown) => void = () => undefined;
    const decide = vi.fn(() => new Promise((accept) => (answer = accept)));
    const closed = mount({ submit: { label: "Reinstate", runningLabel: "Reinstating...", onSubmit: decide } });
    press(named("Reinstate"));
    // The button holds the focus here, so it goes off as `aria-disabled` and keeps the keyboard's place.
    expect(named("Reinstating...").disabled || named("Reinstating...").getAttribute("aria-disabled") === "true").toBe(true);
    press(named("Reinstating..."));
    expect(decide).toHaveBeenCalledTimes(1);
    expect(closed).not.toHaveBeenCalled();
    answer(1);
    await settle();
    expect(closed).toHaveBeenCalledWith(false);
  });

  it("stays open on a refusal and says why", async () => {
    const closed = mount({ submit: { label: "Reinstate", onSubmit: () => Promise.reject(new Error("The account is closed")) } });
    press(named("Reinstate"));
    await settle();
    expect(closed).not.toHaveBeenCalled();
    expect(dialog().textContent).toContain("The account is closed");
  });
});

const asking = () => document.body.querySelector('[role="alertdialog"]') as HTMLElement | null;
const escape = () => act(() => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
/** The button of the discard question; no catalog is loaded here, so a label reads as its key. */
const answerWith = (label: string) => act(() => void [...(asking()?.querySelectorAll("button") ?? [])].find((button) => button.textContent?.includes(label))?.click());

describe("leaving a decision with typed input", () => {
  it("asks before Escape closes it, keeps the typed reason on Keep editing, and closes on Discard", () => {
    const closed = mount({ fields: reasonField, submit: { label: "Revoke", onSubmit: () => undefined } });
    type(dialog().querySelector("input") as HTMLInputElement, "Left the company");
    escape();
    expect(asking()?.textContent).toContain("common.unsavedTitle");
    expect(closed).not.toHaveBeenCalled();
    answerWith("common.keepEditing");
    expect(asking()).toBeNull();
    expect(closed).not.toHaveBeenCalled();
    expect((dialog().querySelector("input") as HTMLInputElement).value).toBe("Left the company");
    escape();
    answerWith("common.discard");
    expect(closed).toHaveBeenCalledWith(false);
  });

  it("asks before the cancel button closes it", () => {
    const closed = mount({ fields: reasonField, submit: { label: "Revoke", onSubmit: () => undefined } });
    type(dialog().querySelector("input") as HTMLInputElement, "x");
    press(named("common.cancel"));
    expect(asking()).not.toBeNull();
    expect(closed).not.toHaveBeenCalled();
  });

  it("closes at once while nothing was typed, by Escape and by the cancel button", () => {
    const closed = mount({ fields: reasonField, submit: { label: "Revoke", onSubmit: () => undefined } });
    escape();
    expect(asking()).toBeNull();
    expect(closed).toHaveBeenCalledWith(false);
    press(named("common.cancel"));
    expect(closed).toHaveBeenCalledTimes(2);
  });

  it("closes at once when the typed value was typed back to the start", () => {
    const closed = mount({ fields: reasonField, submit: { label: "Revoke", onSubmit: () => undefined } });
    const input = dialog().querySelector("input") as HTMLInputElement;
    type(input, "x");
    type(input, "");
    escape();
    expect(asking()).toBeNull();
    expect(closed).toHaveBeenCalledWith(false);
  });

  it("does not ask while the decision is on its way, and does not close either", () => {
    const closed = mount({ fields: reasonField, submit: { label: "Revoke", onSubmit: () => new Promise(() => undefined) } });
    type(dialog().querySelector("input") as HTMLInputElement, "Left the company");
    press(named("Revoke"));
    escape();
    expect(asking()).toBeNull();
    expect(closed).not.toHaveBeenCalled();
  });

  it("closes once the server accepted it without asking, though the reason was typed", async () => {
    const closed = mount({ fields: reasonField, submit: { label: "Revoke", onSubmit: () => Promise.resolve(1) } });
    type(dialog().querySelector("input") as HTMLInputElement, "Left the company");
    press(named("Revoke"));
    await settle();
    expect(asking()).toBeNull();
    expect(closed).toHaveBeenCalledWith(false);
  });

  it("asks again after a refusal, since the typed reason is still there", async () => {
    const closed = mount({ fields: reasonField, submit: { label: "Revoke", onSubmit: () => Promise.reject(new Error("Already revoked")) } });
    type(dialog().querySelector("input") as HTMLInputElement, "Left the company");
    press(named("Revoke"));
    await settle();
    escape();
    expect(asking()).not.toBeNull();
    expect(closed).not.toHaveBeenCalled();
  });

  it("asks nothing of a decision that has no input", () => {
    const closed = mount({ submit: { label: "Reinstate", onSubmit: () => undefined } });
    escape();
    expect(asking()).toBeNull();
    expect(closed).toHaveBeenCalledWith(false);
  });
});

describe("a decision whose fields follow its values", () => {
  it("tells the screen the values as they change, draws the fields the screen answers with and sends them", async () => {
    const onSubmit = vi.fn();
    function Screen() {
      const [live, setLive] = useState<Readonly<Record<string, unknown>>>({});
      const fields = [
        {
          key: "mail",
          title: "Mail",
          fields: [
            { key: "provider", kind: "text" as const, label: "Provider", value: "console" },
            ...(live.provider === "smtp" ? [{ key: "host", kind: "text" as const, label: "Host", value: "" }] : []),
          ],
        },
      ];
      return createElement(ActionDialog, { title: "Server settings", open: true, onOpenChange: () => undefined, fields, onValuesChange: setLive, submit: { label: "Save", onSubmit } });
    }
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(Screen) })));
    const inputs = () => [...dialog().querySelectorAll("input")] as HTMLInputElement[];
    expect(inputs()).toHaveLength(1);
    type(inputs()[0], "smtp");
    expect(inputs()).toHaveLength(2);
    type(inputs()[1], "mail.local");
    press(named("Save"));
    await settle();
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ provider: "smtp", host: "mail.local" }));
  });
});
