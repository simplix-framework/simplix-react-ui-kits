import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordVerbButton, type RecordVerb } from "../record-blocks";

/**
 * A disabled verb's reason: a tooltip on the kit's reason surface that opens on the focus and on
 * a press, since a touch screen has no hover. A press keeps it up for three seconds or until the
 * verb is pressed again.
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
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.useRealTimers();
});

function mount(node: ReactNode) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: node }) })));
}

const blocked = (more: Partial<RecordVerb> = {}) =>
  createElement(RecordVerbButton, { verb: { label: "Register", kind: "primary", onClick: () => undefined, disabled: "Fill in 2 required fields first", ...more } });
const wrapper = () => host?.querySelector('[data-slot="console-verb-blocked"]') as HTMLElement;
const reason = () => document.querySelector('[data-part="console-verb-reason"]');

describe("a disabled verb's reason", () => {
  it("opens on a press, on the kit's reason surface with its mark", async () => {
    mount(blocked());
    expect(reason()).toBeNull();
    await act(async () => wrapper().click());
    expect(reason()?.textContent).toContain("Fill in 2 required fields first");
    expect(reason()?.querySelector('[data-slot="console-verb-reason-icon"]')).not.toBeNull();
  });

  it("closes when the verb is pressed again", async () => {
    mount(blocked());
    await act(async () => wrapper().click());
    expect(reason()).not.toBeNull();
    await act(async () => wrapper().click());
    expect(reason()).toBeNull();
  });

  it("closes three seconds after a press", async () => {
    vi.useFakeTimers();
    mount(blocked());
    await act(async () => wrapper().click());
    expect(reason()).not.toBeNull();
    await act(async () => vi.advanceTimersByTime(3000));
    expect(reason()).toBeNull();
  });

  it("opens on the focus, and the press runs nothing", async () => {
    const onClick = vi.fn();
    mount(blocked({ onClick }));
    await act(async () => wrapper().focus());
    expect(reason()?.textContent).toContain("Fill in 2 required fields first");
    await act(async () => wrapper().click());
    expect(onClick).not.toHaveBeenCalled();
    expect((host?.querySelector("button") as HTMLButtonElement).disabled).toBe(true);
  });
});
