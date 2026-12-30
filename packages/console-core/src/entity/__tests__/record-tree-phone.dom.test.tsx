import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { RecordTree } from "../record-tree";
import type { RecordAction } from "../record-list";

interface Place {
  readonly id: string;
  readonly name: string;
}

let root: Root;
let host: HTMLElement;
let phone: boolean;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query.includes("max-width: 767px"), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
});
beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const ACTIONS: readonly RecordAction<Place>[] = [
  { type: "view", label: "View", onClick: vi.fn() },
  { type: "edit", label: "Edit", onClick: vi.fn() },
  { type: "add-child", label: "Add under it", onClick: vi.fn(), disabled: () => "Nothing stands under a zone" },
  { type: "reorder", label: "Reorder", onClick: vi.fn() },
  { type: "delete", label: "Delete", onClick: vi.fn() },
];
const buttons = () => [...host.querySelectorAll<HTMLButtonElement>("tbody button:not([aria-hidden])")];
/** One column alone, whose name goes on over more lines: such a tree never asks for more room than it has. */
const draw = () =>
  act(() =>
    root.render(
      createElement(UIProvider, {
        children: createElement(RecordTree<Place>, { rows: [{ id: "a", name: "Packing line" }], columns: [{ key: "name", field: "name", header: "Name" }], idField: "id", childrenField: "children" as never, actions: ACTIONS }),
      }),
    ),
  );

it("puts the actions of a row in one menu on a phone, where one that cannot be taken says why", () => {
  phone = true;
  draw();
  expect(buttons()).toHaveLength(1);
  const [more] = buttons();
  expect(more!.getAttribute("aria-haspopup")).toBe("menu");
  expect(more!.dataset.partLarge).toBe("true");
  act(() => void more!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
  const entries = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  expect(entries.map((entry) => entry.textContent)).toEqual(["View", "Edit", "Add under itNothing stands under a zone", "Reorder", "Delete"]);
  expect(entries.map((entry) => entry.getAttribute("aria-disabled"))).toEqual([null, null, "true", null, null]);
});

it("draws a button for each where there is room", () => {
  phone = false;
  draw();
  expect(buttons()).toHaveLength(ACTIONS.length);
});
