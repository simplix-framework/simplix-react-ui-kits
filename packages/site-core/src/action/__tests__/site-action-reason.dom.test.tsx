import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { SiteAction } from "../site-action";

/**
 * A refused action's reason: a tooltip beside it on a hover, the focus and a press. A press runs
 * nothing and submits no form, and keeps the reason up for three seconds or until the next press.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.useRealTimers();
});

function draw(node: ReturnType<typeof createElement>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(node));
}

const button = () => host?.querySelector<HTMLButtonElement>('[data-slot="site-action"]') as HTMLButtonElement;
const tip = () => document.querySelector('[data-slot="site-reason-tip"]');

describe("a refused action's reason", () => {
  it("opens on a press, runs nothing and closes on the next press", async () => {
    const onSelect = vi.fn();
    draw(createElement(SiteAction, { id: "next", label: "Next", tone: "primary", disabled: true, reason: "Pick a visit type first", onSelect }));
    expect(tip()).toBeNull();
    await act(async () => button().click());
    expect(onSelect).not.toHaveBeenCalled();
    expect(tip()?.textContent).toContain("Pick a visit type first");
    expect(tip()?.getAttribute("aria-hidden")).toBe("true");
    expect(tip()?.querySelector('[data-slot="site-reason-tip-icon"]')).not.toBeNull();
    await act(async () => button().click());
    expect(tip()).toBeNull();
  });

  it("closes three seconds after a press", async () => {
    vi.useFakeTimers();
    draw(createElement(SiteAction, { id: "next", label: "Next", disabled: true, reason: "Pick a visit type first" }));
    await act(async () => button().click());
    expect(tip()).not.toBeNull();
    await act(async () => vi.advanceTimersByTime(3000));
    expect(tip()).toBeNull();
  });

  it("opens on the focus and closes when the focus leaves", async () => {
    draw(createElement(SiteAction, { id: "next", label: "Next", disabled: true, reason: "Pick a visit type first" }));
    await act(async () => button().focus());
    expect(tip()).not.toBeNull();
    await act(async () => button().blur());
    expect(tip()).toBeNull();
  });

  it("submits no form when the refused action is its submit", async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault());
    draw(createElement("form", { onSubmit }, createElement(SiteAction, { id: "save", label: "Save", submit: true, disabled: true, reason: "Fill in your birth date first" })));
    await act(async () => button().click());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(tip()?.textContent).toContain("Fill in your birth date first");
  });

  it("shows nothing for an action that waits for its answer", async () => {
    draw(createElement(SiteAction, { id: "send", label: "Send", pending: "Sending the request" }));
    expect(button().disabled).toBe(true);
    await act(async () => button().click());
    expect(tip()).toBeNull();
  });
});

describe("a refused action whose press the page answers", () => {
  const refused = (over: object = {}) => {
    const onSelect = vi.fn();
    const onRefusedSelect = vi.fn();
    const onSubmit = vi.fn((event: Event) => event.preventDefault());
    draw(createElement("form", { onSubmit }, createElement(SiteAction, { id: "sign", label: "Sign", submit: true, disabled: true, reason: "Read the document first", describedBy: "left", onSelect, onRefusedSelect, ...over })));
    return { onSelect, onRefusedSelect, onSubmit };
  };

  it("hands the press over, opens no tooltip by a press, a hover or the focus, and stays refused and described", async () => {
    const { onSelect, onRefusedSelect, onSubmit } = refused();
    await act(async () => button().focus());
    await act(async () => void button().dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(tip()).toBeNull();
    // A browser presses a button that is not natively disabled on Enter and on Space, as a click.
    expect(button().disabled).toBe(false);
    await act(async () => button().click());
    expect([onRefusedSelect, onSelect, onSubmit].map((one) => one.mock.calls.length)).toEqual([1, 0, 0]);
    expect(tip()).toBeNull();
    expect([button().getAttribute("aria-disabled"), button().getAttribute("aria-describedby")]).toEqual(["true", "left"]);
  });

  it("is not asked while the action waits or once it can run", async () => {
    const waiting = refused({ pending: "Sending" });
    await act(async () => button().click());
    expect(waiting.onRefusedSelect).not.toHaveBeenCalled();
    act(() => root?.unmount());
    host?.remove();
    const open = refused({ disabled: false });
    await act(async () => button().click());
    expect([open.onRefusedSelect, open.onSelect].map((one) => one.mock.calls.length)).toEqual([0, 1]);
  });
});
