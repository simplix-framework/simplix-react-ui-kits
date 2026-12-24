import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { fireEvent } from "@testing-library/react";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";
import type { RecordTreeChoice } from "../record-tree-choice";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    run(0);
    return 0;
  });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("CSS", { escape: (value: string) => value });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

async function draw(sections: RecordFormProps["sections"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Recipients", submitLabel: "Save", sections }) }));
    await Promise.resolve();
  });
}

async function press(element: Element) {
  await act(async () => {
    fireEvent.click(element);
    await Promise.resolve();
  });
}

const byRole = (role: string, name: string) =>
  [...document.querySelectorAll<HTMLElement>(`[role="${role}"]`)].find((node) => node.getAttribute("aria-label") === name || node.textContent?.trim() === name);
const button = (name: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find((node) => node.textContent?.trim().startsWith(name));
const chips = () => [...document.querySelectorAll('[data-testid="tree-chip"]')].map((chip) => chip.textContent?.trim());

// An organization that only opens, over staff: Ben cannot be notified, Cho is shut without a reason.
const staff = (organization: Partial<RecordTreeChoice> = {}): RecordTreeChoice[] => [
  {
    value: "org",
    label: "Org",
    branch: true,
    selectable: false,
    icon: createElement("i", { "data-testid": "icon-org" }),
    ...organization,
    children: [
      { value: "a", label: "Ann" },
      { value: "b", label: "Ben", disabled: "No channel" },
      { value: "c", label: "Cho", disabled: true },
    ],
  },
];

describe("a record form tree field with node data", () => {
  it("a treeMulti folder only opens, and items with a reason are shut and say it", async () => {
    await draw([{ key: "s", title: "S", fields: [{ key: "to", kind: "treeMulti", label: "To", value: [], nodes: staff(), cascade: true, limit: 1 }] }]);
    await press(byRole("combobox", "To") ?? document.querySelector('[role="combobox"]')!);
    expect(document.querySelector('[data-testid="icon-org"]')).not.toBeNull();
    expect(byRole("checkbox", "Org")).toBeUndefined();
    // The tree's only root starts open, so its items are drawn without a press on it.
    expect((byRole("checkbox", "Ben") as HTMLButtonElement).disabled).toBe(true);
    // The reason is read beside the name, where a touch screen reads it too, and describes the checkbox.
    const ben = byRole("checkbox", "Ben")?.closest('[data-slot="field-tree-row"]');
    expect(ben?.querySelector('[data-slot="field-tree-reason"]')?.textContent).toBe("No channel");
    expect(ben?.hasAttribute("title")).toBe(false);
    expect(byRole("checkbox", "Ben")?.getAttribute("aria-description")).toBe("No channel");
    expect((byRole("checkbox", "Cho") as HTMLButtonElement).disabled).toBe(true);
    await press(byRole("checkbox", "Ann")!);
    expect(chips()).toEqual(["Ann"]);
    expect(document.querySelector('[data-slot="field-tree-limit"]')?.textContent).toBe("1 / 1");
  });

  it("a fully picked folder reads as one chip with its count and unit", async () => {
    await draw([{ key: "s", title: "S", fields: [{ key: "to", kind: "treeMulti", label: "To", value: ["a"], nodes: staff({ selectable: true }), cascade: true, countUnit: "명" }] }]);
    expect(chips()).toEqual(["Org 1명"]);
  });

  it("a tree folder opens on its name and an item is picked", async () => {
    await draw([{ key: "s", title: "S", fields: [{ key: "host", kind: "tree", label: "Host", value: "", nodes: staff() }] }]);
    await press(document.querySelector('[role="combobox"]')!);
    // The tree's only root starts open: a press on its name closes it, and the next one opens it again.
    await press(button("Org")!);
    expect(button("Ann")).toBeUndefined();
    await press(button("Org")!);
    await press(button("Ann")!);
    expect(document.querySelector('[data-record-field="host"]')?.textContent).toContain("Ann");
  });
});
