import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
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

async function draw(fields: RecordFormProps["sections"][number]["fields"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Account", submitLabel: "Save", sections: [{ key: "s", title: "S", fields }] }) }));
    await Promise.resolve();
  });
}

const TEAMS: RecordTreeChoice[] = [
  { value: "hq", label: "Head office", children: [{ value: "s", label: "Sales" }] },
  { value: "br", label: "Branch", children: [{ value: "d", label: "Desk" }] },
];

/** What a closed reference field with nothing picked asks with. */
const referencePrompt = () => host?.querySelector('[data-slot="field-combobox-label"]')?.textContent;
const closedTree = () => host?.querySelector('[data-slot="field-tree-value"]')?.textContent;
const closedTreeMulti = () => host?.querySelector('[data-slot="field-tree-placeholder"]')?.textContent;

describe("a closed tree field of a record form with nothing picked", () => {
  it("asks with the prompt the form's reference fields ask with, so the pickers of one form read alike", async () => {
    await draw([
      { key: "owner", kind: "reference", label: "Owner", value: "", search: { options: [], loading: false, hasMore: false, onSearch: () => {} } },
      { key: "team", kind: "tree", label: "Team", value: "", nodes: TEAMS },
      { key: "teams", kind: "treeMulti", label: "Teams", value: [], nodes: TEAMS },
    ]);
    const asked = referencePrompt();
    expect(asked).toBeTruthy();
    expect(closedTree()).toBe(asked);
    expect(closedTreeMulti()).toBe(asked);
  });

  it("reads the field's own prompt when one is given", async () => {
    await draw([
      { key: "team", kind: "tree", label: "Team", value: "", nodes: TEAMS, placeholder: "Pick a team" },
      { key: "teams", kind: "treeMulti", label: "Teams", value: [], nodes: TEAMS, placeholder: "Pick teams" },
    ]);
    expect(closedTree()).toBe("Pick a team");
    expect(closedTreeMulti()).toBe("Pick teams");
  });

  it("says in the open tree what a search that found nothing means, where the field names it", async () => {
    await draw([{ key: "approver", kind: "tree", label: "Approver", value: "", nodes: TEAMS, emptyText: "Only people who may approve can be picked." }]);
    await act(async () => host?.querySelector<HTMLElement>('[role="combobox"]')?.click());
    const search = document.body.querySelector<HTMLInputElement>('input[type="search"]');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(search, "nobody");
      search?.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(document.body.textContent).toContain("Only people who may approve can be picked.");
  });
});
