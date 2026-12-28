import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm } from "../record-form";

/**
 * The badge under a form's title that counts the required fields answered: pressed while fields
 * are left, it moves the focus to the first of them; once every one is answered it says so.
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
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function mount(node: ReactNode) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: node }) })));
}

const form = (first: string, second: string) =>
  createElement(RecordForm, {
    title: "Password",
    submitLabel: "Save",
    onSubmit: () => undefined,
    sections: [
      {
        key: "s",
        title: "Section",
        fields: [
          { key: "first", kind: "text", label: "First", required: true, value: first },
          { key: "second", kind: "text", label: "Second", required: true, value: second },
        ],
      },
    ],
  });
const badge = () => host?.querySelector('[data-slot="console-form-progress"]') as HTMLElement | null;

describe("the required progress badge", () => {
  it("counts the answered fields and takes the reader to the first one left", async () => {
    mount(form("set", ""));
    const pressed = badge();
    expect(pressed?.tagName).toBe("BUTTON");
    expect(pressed?.getAttribute("data-done")).toBe("false");
    expect(pressed?.querySelector("strong")?.textContent).toBe("1");
    await act(async () => pressed?.click());
    expect(document.activeElement?.closest("[data-record-field]")?.getAttribute("data-record-field")).toBe("second");
  });

  it("says every required field is answered, and is no button then", () => {
    mount(form("set", "set"));
    const done = badge();
    expect(done?.tagName).toBe("SPAN");
    expect(done?.getAttribute("data-done")).toBe("true");
    expect(done?.querySelector("svg")).not.toBeNull();
  });

  it("counts a list that may stay empty once a row of it asks for a cell, until the cell is filled", () => {
    const list = (rows: readonly Record<string, unknown>[]) =>
      createElement(RecordForm, {
        title: "Type",
        submitLabel: "Save",
        onSubmit: () => undefined,
        sections: [
          {
            key: "s",
            fields: [
              { key: "name", kind: "text", label: "Name", required: true, value: "Tour" },
              { key: "steps", kind: "repeat", label: "Steps", initialRows: 0, rows, columns: [{ key: "approver", kind: "text", label: "Approver", required: true }] },
            ],
          },
        ],
      });
    mount(list([]));
    expect(badge()?.getAttribute("data-done")).toBe("true");
    act(() => root?.unmount());
    mount(list([{ approver: "" }]));
    expect(badge()?.tagName).toBe("BUTTON");
    expect(badge()?.textContent).toContain("1 / 2");
    act(() => root?.unmount());
    mount(list([{ approver: "Kim" }]));
    expect(badge()?.getAttribute("data-done")).toBe("true");
  });

  it("never says that everything is answered while a part of the form says that something is missing", () => {
    const withPart = (unsettled: boolean) =>
      createElement(RecordForm, {
        title: "Settings",
        submitLabel: "Save",
        onSubmit: () => undefined,
        sections: [{ key: "s", fields: [{ key: "name", kind: "text", label: "Name", required: true, value: "Lab" }, { key: "state", kind: "part", label: "State", unsettled: () => unsettled, render: () => "state" }] }],
      });
    mount(withPart(true));
    expect(badge()?.getAttribute("data-done")).toBe("false");
    act(() => root?.unmount());
    mount(withPart(false));
    expect(badge()?.getAttribute("data-done")).toBe("true");
  });
});
