import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { RecordTabList } from "../record-detail";
import { TabLists } from "../record-tab-lists";

/** The control over a tab's lists under a real React root: a press draws the list it names, and its verbs. */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

interface Row {
  readonly id: string;
  readonly name: string;
}

function rowsList(key: string, label: string, names: readonly string[], verb: string): RecordTabList {
  return {
    key,
    label,
    verbs: [{ label: verb, onClick: () => undefined }],
    list: { rows: names.map((name, index) => ({ id: `${key}-${index}`, name })), rowId: (row: Row) => row.id, columns: [{ key: "name", header: "Name", field: "name" }] },
  };
}

function draw(lists: readonly RecordTabList[]): void {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(TabLists, { content: { lists }, label: "Permits" }) })));
}

function tab(name: string): HTMLButtonElement {
  const found = [...(host?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])].find((button) => button.textContent?.startsWith(name));
  if (!found) throw new Error(`no tab ${name}`);
  return found;
}

describe("a tab's lists", () => {
  it("draws the list a press names, with its verbs, and marks it chosen", () => {
    draw([rowsList("grants", "Grants", ["Grant marker"], "Add grant"), rowsList("documents", "Documents", ["Document marker"], "Add document")]);
    expect(host?.textContent).toContain("Grant marker");
    expect(host?.textContent).toContain("Add grant");
    act(() => tab("Documents").click());
    expect(host?.textContent).toContain("Document marker");
    expect(host?.textContent).toContain("Add document");
    expect(host?.textContent).not.toContain("Grant marker");
    expect(host?.textContent).not.toContain("Add grant");
    expect(tab("Documents").getAttribute("aria-selected")).toBe("true");
  });

  it("holds the control in the slot that lays it in two columns on a phone", () => {
    draw([rowsList("grants", "Grants", [], "Add grant"), rowsList("documents", "Documents", [], "Add document")]);
    const tablist = host?.querySelector('[role="tablist"]');
    expect(tablist?.parentElement?.getAttribute("data-slot")).toBe("console-record-tab-lists-choice");
  });
});
