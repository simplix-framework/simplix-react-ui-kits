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

/** What an empty choice field with no options asks with: the kit's own prompt. */
const choicePrompt = () => host?.querySelector<HTMLInputElement>('[data-slot="field-multiselect-input"]')?.placeholder;
const closedTree = () => host?.querySelector('[data-slot="field-tree-value"]')?.textContent;
const closedTreeMulti = () => host?.querySelector('[data-slot="field-tree-placeholder"]')?.textContent;

describe("a closed tree field of a record form with nothing picked", () => {
  it("asks with the prompt the form's other choice fields ask with", async () => {
    await draw([
      { key: "roles", kind: "multi", label: "Roles", value: [], options: [] },
      { key: "team", kind: "tree", label: "Team", value: "", nodes: TEAMS },
      { key: "teams", kind: "treeMulti", label: "Teams", value: [], nodes: TEAMS },
    ]);
    const asked = choicePrompt();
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
});
