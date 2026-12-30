import { act, createElement, useState, useSyncExternalStore, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryHistory } from "@tanstack/react-router";
import { PageHeaderProvider, UIProvider } from "@simplix-react/ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DayLanes } from "../../screen/day-lanes";
import { StageBoard } from "../../screen/stage-board";
import { ConsoleContentColumn } from "../../shell/content-column";
import { CrudPage, type CrudPageNavigation } from "../crud-page";
import type { ConsoleSearch } from "../types";

/**
 * Where the areas of a list that scroll by themselves stand once the record that took the list's place is closed: the
 * kit's own lanes and stage board, and a box a screen names. The page, the column and the history are the real ones, so
 * the list is taken away and drawn anew as on a phone. The layout is a model, since jsdom has none: a box is as long as
 * the rows in it, and it holds its place to that, as a browser does.
 */

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useRouter: () => ROUTER,
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) => select({ location: useAddress(), matches: [{ pathname: useAddress().pathname }] }),
}));
let history: ReturnType<typeof createMemoryHistory>;
const ROUTER = {
  get history() {
    return history;
  },
};
const useAddress = () => useSyncExternalStore((changed) => history.subscribe(changed), () => history.location);

const WINDOW = 400;
const ROW = 60;

let root: Root | undefined;
let host: HTMLElement;
let phone: boolean;
/** How many items each area holds, which the screen has read or not. */
let rows: number;
let read: boolean;
let drawList: () => ReactNode;
let nav: CrudPageNavigation;
let redraw: () => void;

const cards = (stage: string) => Array.from({ length: rows }, (_, at) => ({ key: `${stage}-${at}`, title: `Card ${at}`, onOpen: () => undefined }));
const board = () =>
  createElement(
    "div",
    { "data-frame": "" },
    createElement(StageBoard, { label: "By stage", columns: ["a", "b", "c", "d"].map((key) => ({ key, label: key, count: rows, cards: cards(key), empty: "None" })) }),
  );
const lanes = (label = "The day", date = "today") =>
  createElement(DayLanes, {
    label,
    lanes: Array.from({ length: rows }, (_, at) => ({ key: String(at), name: `Visitor ${at}`, accessibleName: `Visitor ${at}`, bars: [] })),
    scale: 24,
    heads: { name: "Visitor", time: "Time" },
    now: { minute: 720, label: "12:00" },
    focus: { minute: 720, key: date },
  } as never);

function List() {
  const [, setRound] = useState(0);
  redraw = () => setRound((round) => round + 1);
  return read ? drawList() : createElement("p", null, "Reading");
}
function Page() {
  return createElement(CrudPage, {
    spec: { title: "Visits" },
    search: Object.fromEntries(new URLSearchParams(useAddress().search)) as ConsoleSearch,
    onNavigate: (search, options) => {
      const said = Object.entries(search).filter(([, value]) => value !== undefined) as [string, string][];
      const address = `/visits${said.length > 0 ? `?${new URLSearchParams(said)}` : ""}`;
      if (options?.replace) history.replace(address);
      else history.push(address);
    },
    presentation: "panel",
    renderList: (handed) => {
      nav = handed;
      return createElement(List);
    },
    renderDetail: (id, handed) => {
      nav = handed;
      return createElement("article", null, `Record ${id}`, createElement("div", { "data-slot": "crud-detail-body" }, createElement("ul", null, cards("line").map((line) => createElement("li", { key: line.key }, line.title)))));
    },
  });
}
const Screen = () => (useAddress().pathname === "/visits" ? createElement(Page) : createElement("p", null, "Dashboard"));

const settled = () =>
  act(async () => {
    for (let turn = 0; turn < 5; turn++) await new Promise((done) => setTimeout(done, 0));
  });
const does = async (what: () => void) => {
  await act(async () => what());
  await settled();
};
async function open(address: string) {
  history = createMemoryHistory({ initialEntries: [address] });
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(PageHeaderProvider, null, createElement(ConsoleContentColumn, null, createElement(Screen))) }));
  });
  await settled();
}
const box = (selector: string) => host.querySelector(selector) as HTMLElement;
const stage = (key: string) => box(`[data-scroll-place="stage:${key}"]`);
const frame = () => box("[data-frame]");
const day = () => box('[role="table"]');
/** The reader moves a box: the wheel says so before the box moves. */
const scroll = (one: HTMLElement, top: number, left = 0) => {
  window.dispatchEvent(new Event("wheel"));
  one.scrollTop = top;
  one.scrollLeft = left;
};
const press = async (id: string) => {
  window.dispatchEvent(new Event("pointerdown"));
  await does(() => nav.showDetail(id));
};
const CLOSES: [string, () => void][] = [
  ["the button", () => nav.closePanel()],
  ["the phone's back", () => history.back()],
];

beforeEach(() => {
  phone = true;
  rows = 40;
  read = true;
  drawList = board;
  host = document.createElement("div");
  // What the classes of the parts say, since no stylesheet is loaded.
  const sheet = document.createElement("style");
  sheet.textContent = '[data-frame], [data-named], [role="table"], [data-scroll-place^="stage:"] { overflow-x: auto; overflow-y: auto; }';
  document.body.append(sheet, host);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query.includes("max-width: 767px"), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  // Each box holds its place to what stands in it: rows down, and 1000px sideways once anything does.
  const at = new WeakMap<HTMLElement, { top: number; left: number }>();
  const spot = (one: HTMLElement) => at.get(one) ?? at.set(one, { top: 0, left: 0 }).get(one)!;
  const items = (one: HTMLElement) => one.querySelectorAll('li:not(:has(li)), [role="row"]').length;
  const most = (one: HTMLElement) => ({ top: one.tagName === "MAIN" || one.hasAttribute("data-frame") ? 0 : Math.max(0, items(one) * ROW - WINDOW), left: items(one) > 0 ? 1000 : 0 });
  for (const [name, side] of [["scrollTop", "top"], ["scrollLeft", "left"]] as const) {
    vi.spyOn(HTMLElement.prototype, name, "get").mockImplementation(function (this: HTMLElement) {
      return (spot(this)[side] = Math.min(spot(this)[side], most(this)[side]));
    });
    vi.spyOn(HTMLElement.prototype, name, "set").mockImplementation(function (this: HTMLElement, value: number) {
      spot(this)[side] = Math.max(0, Math.min(value, most(this)[side]));
    });
  }
});
afterEach(() => {
  act(() => root?.unmount());
  document.body.replaceChildren();
  root = undefined;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("an area of a list that scrolls by itself, once the record in the list's place is closed", () => {
  it.each(CLOSES)("a stage board stands at its stage, and each stage at its card, when closed by %s", async (_, close) => {
    await open("/visits");
    scroll(frame(), 0, 611);
    scroll(stage("d"), 1800);
    scroll(stage("b"), 300);
    const before = stage("d");
    await press("7");
    expect(host.textContent).toContain("Record 7");
    expect(stage("d")).toBeNull();
    await does(close);
    expect(stage("d")).not.toBe(before);
    expect(frame().scrollLeft).toBe(611);
    expect(["a", "b", "c", "d"].map((key) => stage(key).scrollTop)).toEqual([0, 300, 0, 1800]);
  });

  it.each(CLOSES)("a day's lanes stand at their row and at their hour when closed by %s, over the hour they open at", async (_, close) => {
    drawList = () => lanes();
    await open("/visits");
    scroll(day(), 1700, 40);
    await press("7");
    expect(day()).toBeNull();
    await does(close);
    expect([day().scrollTop, day().scrollLeft]).toEqual([1700, 40]);
  });

  it("another day's lanes stand where they open, and the first day's stay with the way back to them", async () => {
    let date = "2026-12-30";
    drawList = () => lanes("The day", date);
    await open("/visits");
    const opensAt = day().scrollLeft;
    scroll(day(), 1700, 40);
    await press("7");
    date = "2026-12-31";
    await does(() => nav.closePanel());
    expect([day().scrollTop, day().scrollLeft]).toEqual([0, opensAt]);
    date = "2026-12-30";
    await does(() => history.back());
    await does(() => history.back());
    expect([day().scrollTop, day().scrollLeft]).toEqual([1700, 40]);
  });

  it("is given its place once its rows were read, and a shorter one stands at its end", async () => {
    await open("/visits");
    scroll(frame(), 0, 611);
    scroll(stage("d"), 1800);
    await press("7");
    read = false;
    await does(() => nav.closePanel());
    expect(host.textContent).toContain("Reading");
    read = true;
    rows = 20;
    await does(() => redraw());
    expect([frame().scrollLeft, stage("d").scrollTop]).toEqual([611, 20 * ROW - WINDOW]);
    rows = 40;
    await does(() => redraw());
    expect(stage("d").scrollTop).toBe(1800);
  });

  it("is the reader's once they move the page, and holds at the place they left it at then", async () => {
    await open("/visits");
    scroll(stage("d"), 1800);
    await press("7");
    rows = 20;
    await does(() => nav.closePanel());
    scroll(stage("d"), 100);
    rows = 40;
    await does(() => redraw());
    expect(stage("d").scrollTop).toBe(100);
    await press("8");
    await does(() => nav.closePanel());
    expect(stage("d").scrollTop).toBe(100);
  });

  it("is let go of a moment after it reached its place", async () => {
    await open("/visits");
    scroll(stage("d"), 1800);
    await press("7");
    await does(() => nav.closePanel());
    const held = stage("d");
    expect(held.style.overflowAnchor).toBe("none");
    await act(() => new Promise((done) => setTimeout(done, 1_100)));
    expect(held.style.overflowAnchor).toBe("");
    held.scrollTop = 500;
    rows = 39;
    await does(() => redraw());
    expect(held.scrollTop).toBe(500);
  });

  it("keeps two areas of one screen apart, by the name a screen gives and by their order where the name is one", async () => {
    drawList = () => createElement("div", null, lanes("Morning"), lanes("Evening"), createElement("div", { "data-named": "", "data-scroll-place": "tiles" }, createElement("ul", null, createElement("li", null, "Tile"))));
    await open("/visits");
    const areas = () => [...host.querySelectorAll<HTMLElement>('[role="table"], [data-named]')];
    scroll(areas()[0]!, 200, 10);
    scroll(areas()[1]!, 900, 20);
    scroll(areas()[2]!, 0, 700);
    await press("7");
    await does(() => nav.closePanel());
    expect(areas().map((one) => [one.scrollTop, one.scrollLeft])).toEqual([[200, 10], [900, 20], [0, 700]]);
  });

  it("opens at its top from the menu, and the way back from another screen finds it", async () => {
    await open("/visits");
    scroll(stage("c"), 700);
    await does(() => history.push("/dashboard"));
    await does(() => history.back());
    expect(stage("c").scrollTop).toBe(700);
    await does(() => history.push("/dashboard"));
    await does(() => history.push("/visits"));
    expect(stage("c").scrollTop).toBe(0);
  });

  it("is not moved by a record that opens beside it", async () => {
    phone = false;
    await open("/visits");
    scroll(stage("d"), 1800);
    const before = stage("d");
    await does(() => nav.showDetail("7"));
    await does(() => nav.closePanel());
    expect(stage("d")).toBe(before);
    expect(stage("d").scrollTop).toBe(1800);
  });
});

describe("the list beside its record, on the way back from the screen a link of the record led to", () => {
  it("stands at the row it was left at, and the record at its line", async () => {
    phone = false;
    drawList = () => createElement("ul", null, cards("x").map((card) => createElement("li", { key: card.key, "data-testid": `list-row-${card.key}` }, card.title)));
    const sheet = document.createElement("style");
    sheet.textContent = '[data-slot="crud-list-detail-list"], [data-slot="crud-detail-body"] { overflow-y: auto; }';
    document.body.append(sheet);
    await open("/visits?id=x-30");
    const list = () => box('[data-slot="crud-list-detail-list"]');
    const record = () => box('[data-slot="crud-detail-body"]');
    scroll(list(), 1500);
    scroll(record(), 800);
    await does(() => history.push("/dashboard"));
    expect(list()).toBeNull();
    await does(() => history.back());
    expect([list().scrollTop, record().scrollTop]).toEqual([1500, 800]);
  });
});
