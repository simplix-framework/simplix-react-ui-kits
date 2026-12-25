import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter, type RouterBlockRequest } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { holdsUnsavedInput } from "../../entity/unsaved-input";
import { ActionDialog, type ActionDialogProps } from "../action-dialog";

/**
 * A dialog with changed input holds the navigation that would discard it, but pressing its main
 * button is a decision, not leaving: a decision that moves the address itself (a choice that opens
 * a form on a new address) is not held by the dialog's own guard.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;
/** The latest request the dialog's guard made of the router. */
let asked: RouterBlockRequest | undefined;

const router: RouterAdapter = {
  navigate: () => undefined,
  getSearchParams: () => new URLSearchParams(),
  setSearchParams: () => undefined,
  useCurrentPath: () => "/spaces",
  useBlocker: (request) => {
    asked = request;
  },
};

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  asked = undefined;
  closed = 0;
});

let closed = 0;
const kindField = [{ key: "kind", fields: [{ key: "kind", kind: "radio" as const, label: "Kind", required: true, value: "BUILDING", options: [{ value: "BUILDING", label: "Building" }, { value: "ZONE", label: "Zone" }] }] }];

function mount(props: Omit<ActionDialogProps, "open" | "onOpenChange" | "title">) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const dialog = createElement(ActionDialog, { ...props, title: "Add space", open: true, onOpenChange: (open) => void (closed += open ? 0 : 1) });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: dialog }) })));
}

const dialog = () => document.body.querySelector('[role="dialog"]') as HTMLElement;
const named = (label: string) => [...dialog().querySelectorAll("button")].find((button) => button.textContent?.includes(label)) as HTMLButtonElement;
const choose = (label: string) => act(() => void ([...dialog().querySelectorAll('[role="radio"]')].find((radio) => radio.textContent?.includes(label) || radio.getAttribute("aria-label") === label || radio.closest("label")?.textContent?.includes(label)) as HTMLElement).click());
const settle = () => act(async () => void (await Promise.resolve()));

describe("a decision that moves the address", () => {
  it("holds navigation while the changed choice is only typed", () => {
    mount({ fields: kindField, submit: { label: "Add", onSubmit: () => undefined } });
    choose("Zone");
    expect(asked?.enabled).toBe(true);
  });

  it("holds nothing where the input only confirms the decision", () => {
    mount({ fields: kindField, guardInput: false, submit: { label: "Add", onSubmit: () => undefined } });
    choose("Zone");
    expect(asked?.enabled ?? false).toBe(false);
  });

  it("says that it holds unsaved input until the server took the decision, though leaving is no longer asked about", async () => {
    mount({ fields: kindField, submit: { label: "Add", onSubmit: () => new Promise(() => undefined) } });
    expect(holdsUnsavedInput()).toBe(false);
    choose("Zone");
    act(() => void named("Add").click());
    await settle();
    expect(asked?.enabled).toBe(false);
    expect(holdsUnsavedInput()).toBe(true);
  });

  it("runs its decision with the guard stood down, so the move it makes is not held", () => {
    let guardAtDecision: boolean | undefined;
    mount({ fields: kindField, submit: { label: "Add", onSubmit: () => { guardAtDecision = asked?.enabled; } } });
    choose("Zone");
    act(() => void named("Add").click());
    expect(guardAtDecision).toBe(false);
  });

  it("holds navigation again after a refusal, since the changed choice is still there", async () => {
    mount({ fields: kindField, submit: { label: "Add", onSubmit: () => Promise.reject(new Error("refused")) } });
    choose("Zone");
    act(() => void named("Add").click());
    await settle();
    expect(asked?.enabled).toBe(true);
  });
});

describe("a decision that asks in its own words before it closes over typed input", () => {
  const leaveQuestion = { title: "Close without adding", description: "The picks of this window are dropped; the form stays.", confirmLabel: "Close", cancelLabel: "Keep picking" };
  const alert = () => document.body.querySelector('[role="alertdialog"]') as HTMLElement | null;
  const pressIn = (box: HTMLElement, label: string) => act(() => void [...box.querySelectorAll("button")].find((button) => button.textContent === label)?.click());

  it("closes at once while nothing was typed", () => {
    mount({ fields: kindField, leaveQuestion, closeLabel: "Leave", submit: { label: "Add", onSubmit: () => undefined } });
    act(() => void named("Leave").click());
    expect(alert()).toBeNull();
    expect(closed).toBe(1);
  });

  it("asks the question it was given, stays for the one answer and closes for the other", () => {
    mount({ fields: kindField, leaveQuestion, closeLabel: "Leave", submit: { label: "Add", onSubmit: () => undefined } });
    choose("Zone");
    act(() => void named("Leave").click());
    expect(alert()?.textContent).toContain("The picks of this window are dropped");
    pressIn(alert()!, "Keep picking");
    expect(alert()).toBeNull();
    expect(closed).toBe(0);
    act(() => void named("Leave").click());
    pressIn(alert()!, "Close");
    expect(closed).toBe(1);
  });
});
