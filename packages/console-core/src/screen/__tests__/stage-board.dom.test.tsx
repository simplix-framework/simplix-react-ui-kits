import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { StageBoard, StagePriority, type StageCard, type StageColumn, type StagePriorityProps } from "../stage-board";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function mount(element: ReturnType<typeof createElement>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: element })));
  return host;
}

const card = (over: Partial<StageCard> = {}): StageCard => ({ key: "v1", title: "Kim", onOpen: () => undefined, ...over });
const column = (over: Partial<StageColumn> = {}): StageColumn => ({ key: "DRAFT", label: "Draft", count: 0, cards: [], empty: "Nothing here", ...over });
const board = (columns: readonly StageColumn[], motionKey = 0) => mount(createElement(StageBoard, { label: "Requests by stage", columns, motionKey }));
const bands = (drawn: HTMLElement) => [...drawn.querySelectorAll('[data-slot="console-stage-band"]')];

describe("StageBoard", () => {
  it("draws the stages in order, the first with a flat tail, the last with a flat head and the accent", () => {
    const drawn = board([column({ key: "a", label: "Draft" }), column({ key: "b", label: "Host" }), column({ key: "c", label: "Security" }), column({ key: "d", label: "Approved" })]);
    expect(bands(drawn).map((band) => band.querySelector("h3")?.textContent)).toEqual(["Draft", "Host", "Security", "Approved"]);
    expect(bands(drawn).map((band) => band.getAttribute("data-place"))).toEqual(["first", "middle", "middle", "last"]);
    expect(bands(drawn).map((band) => band.getAttribute("data-shade"))).toEqual(["1", "2", "3", "end"]);
  });

  it("counts a stage, and a part of it over its whole where a view counts a part", () => {
    const drawn = board([column({ key: "a", count: 10 }), column({ key: "b", count: 4, of: 10 })]);
    expect(bands(drawn).map((band) => band.querySelector("span")?.textContent)).toEqual(["10", "4/10"]);
  });

  it("draws a dash for a count that is being read, and no whole beside it", () => {
    const drawn = board([column({ key: "a", count: null }), column({ key: "b", count: null, of: 10 })]);
    expect(bands(drawn).map((band) => band.querySelector("span")?.textContent)).toEqual(["-", "-"]);
  });

  it("says a stage lists nothing in the caller's words", () => {
    const drawn = board([column({ empty: "No request matches" })]);
    expect(drawn.querySelector('[data-slot="console-stage-empty"]')?.textContent).toBe("No request matches");
  });

  it("opens the item a card stands for and marks the one open over the board", () => {
    const onOpen = vi.fn();
    const drawn = board([column({ cards: [card({ key: "v1", title: "Kim", onOpen }), card({ key: "v2", title: "Lee", selected: true })] })]);
    const buttons = [...drawn.querySelectorAll('[data-slot="console-stage-card"]')] as HTMLButtonElement[];
    act(() => buttons[0].click());
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(buttons.map((one) => one.getAttribute("aria-current"))).toEqual([null, "true"]);
  });

  it("draws what a card carries: the tag, the lines, the count of the others", () => {
    const drawn = board([column({ cards: [card({ tag: "Walk-in", more: "+2", when: "Today 10:00", whenStrong: true, sub: { text: "Acme" }, note: "Line audit", alert: true })] })]);
    const one = drawn.querySelector('[data-slot="console-stage-card"]');
    for (const text of ["Walk-in", "Kim", "+2", "Today 10:00", "Acme", "Line audit"]) expect(one?.textContent).toContain(text);
    expect(one?.getAttribute("data-alert")).toBe("true");
    expect(one?.querySelector('[data-slot="console-stage-card-when"]')?.getAttribute("data-strong")).toBe("true");
  });

  it("fades a card the view leaves out and keeps it in place", () => {
    const drawn = board([column({ cards: [card({ key: "v1", dimmed: true }), card({ key: "v2" })] })]);
    expect([...drawn.querySelectorAll('[data-slot="console-stage-card-frame"]')].map((one) => one.getAttribute("data-dimmed"))).toEqual(["true", "false"]);
  });

  it("marks a card that moved a moment ago and rolls the counts that changed", () => {
    const drawn = board([column({ key: "a", rolled: true, count: 3 }), column({ key: "b", count: 1, cards: [card({ moved: "Just moved" })] })], 2);
    expect(drawn.querySelector('[data-slot="console-stage-card-moved"]')?.textContent).toBe("Just moved");
    expect(drawn.querySelector('[data-slot="console-stage-card"]')?.getAttribute("data-moved")).toBe("true");
    const counts = [...drawn.querySelectorAll('[data-slot="console-stage-band-count"]')];
    expect(counts.map((one) => one.getAttribute("data-rolled"))).toEqual(["true", "false"]);
  });

  it("ends a stage that holds more than it lists with the notice and the way to the rest", () => {
    const onClick = vi.fn();
    const drawn = board([column({ cards: [card()], foot: { text: "50 shown, 12 more in the list", action: { label: "Whole list", onClick } } })]);
    const foot = drawn.querySelector('[data-slot="console-stage-foot"]');
    expect(foot?.textContent).toContain("50 shown, 12 more in the list");
    act(() => (foot?.querySelector("button") as HTMLButtonElement).click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("StagePriority", () => {
  const strip = (over: Partial<StagePriorityProps> = {}) => mount(createElement(StagePriority, { title: "Look first", items: [], empty: "Nothing pressing", ...over }));

  it("says so when nothing is pressing", () => {
    const drawn = strip();
    expect(drawn.textContent).toContain("Nothing pressing");
    expect(drawn.querySelector("button")).toBeNull();
  });

  it("opens an item and shows the rest through its own press", () => {
    const onOpen = vi.fn();
    const onMore = vi.fn();
    const drawn = strip({ title: "Look first 3", items: [{ key: "v1", tag: "Walk-in", text: "Kim, filed 09:40", onOpen }], more: { label: "2 more", onClick: onMore } });
    const buttons = [...drawn.querySelectorAll("button")];
    expect(buttons.map((one) => one.textContent)).toEqual(["Walk-inKim, filed 09:40", "2 more"]);
    act(() => buttons[0].click());
    act(() => buttons[1].click());
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onMore).toHaveBeenCalledTimes(1);
    expect(drawn.textContent).not.toContain("Nothing pressing");
  });
});
