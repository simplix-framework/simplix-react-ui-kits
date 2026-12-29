import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";
import { treeNodeOf, type RecordTreeChoice } from "../record-tree-choice";

// The tests read no catalog, and the name a gone value keeps goes into a sentence of it (`ko.json`, `en.json`, `ja.json`).
vi.mock("@simplix-react/i18n/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@simplix-react/i18n/react")>()),
  useTranslation: () => ({ t: (key: string, values?: { readonly name?: string }) => (key === "recordForm.treeMissing" ? `${values?.name} (gone)` : key), locale: "en" }),
}));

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

const SALES: RecordTreeChoice = { value: "0a1b", label: "Sales" };
const HQ = (children: readonly RecordTreeChoice[]): RecordTreeChoice[] => [{ value: "hq", label: "Head office", children }];

/** Draws the form, or draws it again over the tree as it is read by then. */
async function draw(field: Partial<RecordFormProps["sections"][number]["fields"][number]>) {
  if (!host) {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  }
  const fields = [{ key: "team", kind: "tree", label: "Team", value: "0a1b", nodes: [], ...field }] as RecordFormProps["sections"][number]["fields"];
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Account", submitLabel: "Save", sections: [{ key: "s", title: "S", fields }] }) }));
    await Promise.resolve();
  });
}
const closed = () => host?.querySelector('[data-slot="field-tree-value"]')?.textContent ?? "";

describe("a tree field whose value left the tree while the form stood open", () => {
  it("keeps the name it was drawn by and says that it is gone, never the id", async () => {
    await draw({ nodes: HQ([SALES]) });
    expect(closed()).toBe("Sales");
    await draw({ nodes: HQ([]) });
    expect(closed()).toBe("Sales (gone)");
  });

  it("says so without a name where none was ever drawn, and says nothing of it before the tree was read", async () => {
    await draw({ nodes: [], loading: true });
    const waiting = closed();
    expect(waiting).not.toContain("0a1b");
    await draw({ nodes: HQ([]) });
    expect(closed()).toBe("recordForm.treeMissingUnnamed");
    expect(closed()).not.toBe(waiting);
  });

  it("asks as ever where nothing is picked", async () => {
    await draw({ value: "", nodes: HQ([SALES]) });
    expect(closed()).not.toContain("Sales");
  });
});

/** The words of the chips a field of several values draws, and the button that takes the one named out. */
const chipNodes = () => [...(host?.querySelectorAll('[data-part="field-multiselect-chip"]') ?? [])];
const chips = () => chipNodes().map((chip) => chip.textContent ?? "");
const takeOut = async (name: string) => {
  const chip = chipNodes().find((one) => one.textContent?.includes(name));
  await act(async () => {
    chip?.querySelector("button")?.click();
    await Promise.resolve();
  });
};

describe("a field of several values, one of which left its list while the form stood open", () => {
  const OPS = { value: "2c3d", label: "Operations" };

  it.each([
    ["multi", (held: readonly RecordTreeChoice[]) => ({ kind: "multi" as const, options: held.map(({ value, label }) => ({ value, label })) })],
    ["treeMulti", (held: readonly RecordTreeChoice[]) => ({ kind: "treeMulti" as const, nodes: HQ(held) })],
  ])("keeps its chip in a %s field, which says that it is gone and takes it out", async (_kind, over) => {
    const value = ["0a1b", "2c3d"];
    await draw({ ...over([SALES, OPS]), value });
    expect(chips()).toEqual(["Sales", "Operations"]);
    await draw({ ...over([OPS]), value });
    expect(chips()).toHaveLength(2);
    expect(chips()).toContain("Sales (gone)");
    expect(host?.textContent).not.toContain("0a1b");
    await takeOut("Sales (gone)");
    expect(chips()).toEqual(["Operations"]);
  });

  it("leaves a value the list never held to the field of a plain list, and names it as an entry in a tree", async () => {
    await draw({ kind: "multi", options: [OPS], value: ["0a1b", "2c3d"] });
    expect(chips()).toEqual(["Operations"]);
    await draw({ kind: "treeMulti", nodes: HQ([OPS]), value: ["0a1b", "2c3d"] });
    expect(chips()).toContain("recordForm.treeMissingUnnamed");
  });
});

// On a phone a long name pushed the mark of a gone value and the button that takes it out off the screen (F-S-533).
describe("a chip longer than its field", () => {
  it.each([
    ["multi", { kind: "multi" as const, options: [SALES] }],
    ["treeMulti", { kind: "treeMulti" as const, nodes: HQ([SALES]) }],
  ])("stands in the slot that lets it go on over more lines, in a %s field", async (_kind, field) => {
    await draw({ ...field, value: ["0a1b"] });
    expect(chipNodes()).toHaveLength(1);
    expect(chipNodes()[0]?.closest('[data-slot="console-chip-field"]')).not.toBeNull();
  });
});

describe("the name a gone value of a tree of several keeps", () => {
  it("is what it was called once chosen, with the rows above it", async () => {
    const floor: RecordTreeChoice = { value: "f3", label: "3F", chosenLabel: "Main · 3F" };
    await draw({ kind: "treeMulti", nodes: HQ([floor]), value: ["f3"] });
    expect(chips()).toEqual(["Main · 3F"]);
    await draw({ kind: "treeMulti", nodes: HQ([]), value: ["f3"] });
    expect(chips()).toEqual(["Main · 3F (gone)"]);
  });
});

describe("treeNodeOf", () => {
  it("finds a node at any depth, and nothing for a value the tree does not hold", () => {
    expect(treeNodeOf(HQ([SALES]), "0a1b")).toBe(SALES);
    expect(treeNodeOf(HQ([SALES]), "none")).toBeUndefined();
  });
});
