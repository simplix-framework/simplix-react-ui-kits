import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider, UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordDetail } from "../../entity/record-detail";
import { holdsUnsavedInput, useUnsavedInput } from "../../entity/unsaved-input";
import { CrudPage, CrudPresentationProvider, type CrudPagePresentation } from "../crud-page";
import { useKeptRecordState } from "../kept-record-state";
import type { ConsoleSearch } from "../types";

/**
 * The reader's switch between a panel, a drawer, a dialog and the page while the record holds
 * something: the tab it is read on, a grid being edited, a draft of its own.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;
let presentation: CrudPagePresentation = "panel";
let search: ConsoleSearch = { id: "7" };
let setKept: ((next: string) => void) | undefined;
let setTyped: ((next: string) => void) | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("CSS", { escape: (text: string) => text });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = () => false;
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
});
beforeEach(() => {
  presentation = "panel";
  search = { id: "7" };
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

/** A record with a draft that outlives the switch, one that does not, and a dialog that reads another record. */
function Role({ id }: { readonly id: string }) {
  const [kept, keep] = useKeptRecordState("grid", "nothing");
  const [typed, type] = useState("");
  setKept = keep;
  setTyped = type;
  useUnsavedInput(kept !== "nothing", { kept: true });
  useUnsavedInput(typed !== "");
  return createElement(
    "div",
    { "data-role": id },
    createElement(RecordDetail, {
      title: `Role ${id}`,
      tabs: [
        { key: "overview", label: "Overview", sections: [{ key: "one", fields: [{ label: "Code", value: "GUEST" }] }] },
        { key: "permissions", label: "Permissions", sections: [{ key: "grid", fields: [{ label: "Grid", value: kept }, { label: "Typed", value: typed || "none" }] }] },
      ],
    } as never),
    createElement(CrudPresentationProvider, { value: undefined }, createElement(Beside)),
  );
}

/** A record its host mounts over this one, which names its state by the same word. */
function Beside() {
  const [kept] = useKeptRecordState("grid", "its own");
  return createElement("p", { "data-beside": "" }, kept);
}

function draw(): void {
  const page = createElement(CrudPage, {
    spec: { title: "Roles" },
    search,
    onNavigate: () => undefined,
    presentation,
    presentationSwitch: { value: presentation, onChange: (next: CrudPagePresentation) => { presentation = next; draw(); }, remember: false, onRememberChange: () => undefined },
    renderList: () => createElement("div", null, "rows"),
    renderDetail: (id) => createElement(Role, { id }),
    renderEdit: () => createElement("div", null, "form"),
  });
  if (!root) {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  }
  root.render(createElement(UIProvider, { children: createElement(TooltipProvider, null, page) }));
}
const wait = (ms: number) => act(() => new Promise<void>((done) => setTimeout(done, ms)));
const show = async (next: ConsoleSearch = search) => {
  search = next;
  act(() => draw());
  // The record before it fades out first.
  await wait(300);
};
const record = () => document.querySelector<HTMLElement>("[data-role]")!;
const openTab = () => record().querySelector('[role="tab"][aria-selected="true"]')?.textContent;
const pickTab = (name: string) => act(async () => {
  const tab = [...record().querySelectorAll<HTMLElement>('[role="tab"]')].find((one) => one.textContent === name)!;
  tab.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
});
const places = () => [...record().querySelectorAll<HTMLButtonElement>("[role=group] button[aria-pressed]")];
const switchTo = async (at: number) => {
  act(() => places()[at]!.click());
  await wait(20);
};
const question = () => document.querySelector<HTMLElement>("[role=alertdialog]");
const answer = async (at: "confirm" | "keep") => {
  const buttons = [...question()!.querySelectorAll<HTMLButtonElement>("button")];
  const discards = buttons.find((one) => /discard/i.test(one.textContent ?? ""))!;
  act(() => (at === "confirm" ? discards : buttons.find((one) => one !== discards)!).click());
  await wait(20);
};

describe("a record drawn in another place by the reader's switch", () => {
  it("stays on its tab with the grid being edited, in every place, and asks nothing", async () => {
    await show();
    await pickTab("Permissions");
    act(() => setKept?.("ticked"));
    expect(holdsUnsavedInput()).toBe(true);
    for (const [at, place] of [[1, "drawer"], [2, "dialog"], [3, "page"], [0, "panel"]] as const) {
      const before = record();
      await switchTo(at);
      expect(question()).toBeNull();
      expect(presentation).toBe(place);
      expect(record()).not.toBe(before);
      expect([openTab(), record().textContent?.includes("ticked")]).toEqual(["Permissions", true]);
    }
  });

  it("takes what is set by a save that began before the switch", async () => {
    await show();
    await pickTab("Permissions");
    act(() => setKept?.("ticked"));
    const before = setKept;
    await switchTo(3);
    act(() => before?.("saved"));
    expect(record().textContent).toContain("saved");
  });

  it("begins anew once it was closed, opened to edit or left for another record", async () => {
    for (const away of [{}, { id: "7", mode: "edit" }, { id: "8" }] as const) {
      await show({ id: "7" });
      await pickTab("Permissions");
      act(() => setKept?.("ticked"));
      await show(away as ConsoleSearch);
      if ("id" in away && !("mode" in away)) expect([record().dataset.role, openTab()]).toEqual(["8", "Overview"]);
      await show({ id: "7" });
      expect(openTab()).toBe("Overview");
      await pickTab("Permissions");
      expect(record().textContent).toContain("nothing");
    }
  });

  it("leaves a record its host mounts over it with a state of its own", async () => {
    await show();
    act(() => setKept?.("ticked"));
    expect(document.querySelector("[data-beside]")?.textContent).toBe("its own");
  });

  it("asks before input that would go with the switch, and switches on the answer alone", async () => {
    await show();
    act(() => setTyped?.("Hong"));
    await switchTo(3);
    expect([question() !== null, presentation]).toEqual([true, "panel"]);
    await answer("keep");
    expect([question(), presentation]).toEqual([null, "panel"]);
    await switchTo(3);
    await answer("confirm");
    expect(presentation).toBe("page");
    expect(holdsUnsavedInput()).toBe(false);
    // Nothing is held any more, so the next switch asks nothing; the place it stands in asks nothing either.
    await switchTo(1);
    expect(presentation).toBe("drawer");
    act(() => setTyped?.("Kim"));
    await switchTo(1);
    expect(question()).toBeNull();
  });
});
