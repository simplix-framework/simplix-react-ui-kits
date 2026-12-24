import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { DashboardTaskList, type TaskEntry } from "../task-list";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // The reason of a held action stands in a tip, which measures its arrow.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function draw(entries: readonly TaskEntry[]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(DashboardTaskList, { entries, emptyLabel: "Nothing to handle" }) })));
  return host;
}

describe("DashboardTaskList", () => {
  it("says so where there is nothing to handle", () => {
    expect(draw([]).textContent).toBe("Nothing to handle");
  });

  it("opens an item from its row", () => {
    const onClick = vi.fn();
    const list = draw([{ key: "a", title: "Hong Gaeun", sub: "Line audit", due: "15 min", onClick }]);
    act(() => list.querySelector<HTMLButtonElement>("button")?.click());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(list.querySelectorAll("button")).toHaveLength(1);
  });

  it("runs a row's own action without opening the item, as a control beside the row", () => {
    const onClick = vi.fn();
    const run = vi.fn();
    const list = draw([{ key: "a", title: "Hong Gaeun", onClick, action: { label: "Confirm arrival", onClick: run } }]);
    const [row, action] = [...list.querySelectorAll<HTMLButtonElement>("button")];
    expect(row?.contains(action ?? null)).toBe(false);
    act(() => action?.click());
    expect(run).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("closes an action that cannot be done now and tells why on it", () => {
    const run = vi.fn();
    const list = draw([{ key: "a", title: "Hong Gaeun", onClick: () => undefined, action: { label: "Confirm arrival", onClick: run, disabled: "Only an approved visit can be checked in" } }]);
    const action = [...list.querySelectorAll<HTMLButtonElement>("button")][1];
    // Refused but reachable: a natively disabled button takes neither the focus nor a press that would tell why.
    expect([action?.disabled, action?.getAttribute("aria-disabled")]).toEqual([false, "true"]);
    expect(action?.getAttribute("aria-description")).toBe("Only an approved visit can be checked in");
    act(() => action?.click());
    expect(run).not.toHaveBeenCalled();
  });

  it("draws each reason an item waits under its title", () => {
    const list = draw([{ key: "a", title: "Hong Gaeun", onClick: () => undefined, badges: [{ label: "Walk-in", tone: "info" }, { label: "Steps open", tone: "warning" }] }]);
    expect(list.textContent).toContain("Walk-in");
    expect(list.textContent).toContain("Steps open");
  });
});
