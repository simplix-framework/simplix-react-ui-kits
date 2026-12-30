import { act, createElement, useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryHistory } from "@tanstack/react-router";
import { PageHeaderProvider, UIProvider } from "@simplix-react/ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ConsoleContentColumn } from "../../shell/content-column";
import { useShowSavedRow } from "../../shell/scroll-places";
import { CrudPage, type CrudPageNavigation } from "../crud-page";
import type { ConsoleSearch } from "../types";

/**
 * Where a list stands once the record that took its place is closed. The page, the column and the history are the real
 * ones, so the list is taken away and drawn anew as on a phone; the layout is a model, since jsdom has none. Every
 * element that says its height in `data-h` takes that much of the column, and the column holds its place to what is in
 * it, as a browser does each time the layout is read.
 */

// What the page and the column read of the router, over its own history: its components would bring another React.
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

const WINDOW = 600;
const ROW = 40;
const CARD = 150;
const RECORD = 1400;

let root: Root | undefined;
let host: HTMLElement;
let phone: boolean;
/** The records in the order the server gives them now. */
let order: string[];
let nav: CrudPageNavigation;
let showRow: (id: string) => void;
let redraw: () => void;

const column = () => host.querySelector("main") as HTMLElement;
const heights = (upTo?: Element) => {
  let sum = 0;
  for (const one of column().querySelectorAll<HTMLElement>("[data-h]")) {
    if (one === upTo) break;
    sum += Number(one.dataset.h);
  }
  return sum;
};
const inSight = (id: string) => {
  const row = column().querySelector(`[data-testid="list-row-${id}"]`) as HTMLElement;
  const top = heights(row) - column().scrollTop;
  return top >= 0 && top + Number(row.dataset.h) <= WINDOW;
};

/** A list as the framework draws one: a table at first, and cards once it has measured how narrow it is. */
function List() {
  const [cards, setCards] = useState(false);
  const [, setRound] = useState(0);
  redraw = () => setRound((round) => round + 1);
  // It measures the table it drew, and the column gives the place up to what stands there then.
  useLayoutEffect(() => void column().scrollTop);
  useEffect(() => setCards(phone), []);
  return createElement("ul", { key: String(cards) }, order.map((id) => createElement("li", { key: id, "data-testid": `list-row-${id}`, "data-h": cards ? CARD : ROW }, id)));
}

function Page() {
  showRow = useShowSavedRow();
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
      return createElement("article", { "data-h": RECORD }, `Record ${id}`);
    },
    renderNew: (handed) => {
      nav = handed;
      return createElement("form", { "data-h": RECORD }, "New");
    },
    renderEdit: (id, handed) => {
      nav = handed;
      return createElement("form", { "data-h": RECORD }, `Edit ${id}`);
    },
  });
}

const Screen = () => (useAddress().pathname === "/visits" ? createElement(Page) : createElement("div", { "data-h": 3000 }, "Dashboard"));
async function open(address: string) {
  history = createMemoryHistory({ initialEntries: [address] });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(PageHeaderProvider, null, createElement(ConsoleContentColumn, null, createElement(Screen))) }));
  });
  await settled();
  let top = 0;
  Object.defineProperty(column(), "scrollTop", {
    get: () => (top = Math.max(0, Math.min(top, heights() - WINDOW))),
    set: (value: number) => {
      top = Math.max(0, Math.min(value, heights() - WINDOW));
    },
  });
}
const settled = () =>
  act(async () => {
    for (let turn = 0; turn < 5; turn++) await new Promise((done) => setTimeout(done, 0));
  });
const does = async (what: () => void) => {
  await act(async () => what());
  await settled();
};
/** The reader scrolls: the wheel says so before the column moves. */
const scrollTo = (top: number) => {
  window.dispatchEvent(new Event("wheel"));
  column().scrollTop = top;
};
/** Opens the record as a press of its row does. */
const press = async (id: string) => {
  window.dispatchEvent(new Event("pointerdown"));
  await does(() => nav.showDetail(id));
};

beforeEach(() => {
  phone = true;
  order = Array.from({ length: 20 }, (_, at) => String(at));
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query.includes("max-width: 767px"), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const top = this.dataset.h === undefined ? 0 : heights(this) - column().scrollTop;
    return { top, bottom: top + Number(this.dataset.h ?? WINDOW) } as DOMRect;
  });
  Element.prototype.scrollIntoView = function (this: Element) {
    const top = heights(this);
    const height = Number((this as HTMLElement).dataset.h);
    if (top < column().scrollTop) column().scrollTop = top;
    else if (top + height > column().scrollTop + WINDOW) column().scrollTop = top + height - WINDOW;
  };
});
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  root = undefined;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a list whose record took its place", () => {
  it.each([
    ["the button", () => nav.closePanel()],
    ["the phone's back", () => history.back()],
  ])("stands where it was left when the record is closed by %s, and the record had opened at its top", async (_, close) => {
    await open("/visits");
    scrollTo(1900);
    await press("14");
    expect(host.textContent).toContain("Record 14");
    expect(host.querySelector("ul")).toBeNull();
    expect(column().scrollTop).toBe(0);
    scrollTo(700);
    await does(close);
    expect(host.querySelector("ul")).not.toBeNull();
    expect(column().scrollTop).toBe(1900);
    // The next record is not opened where the one before it was left.
    await press("15");
    expect(column().scrollTop).toBe(0);
    await does(close);
    expect(column().scrollTop).toBe(1900);
  });

  it("stands there after a form too, whether it was left or saved", async () => {
    await open("/visits");
    scrollTo(1200);
    await does(() => nav.showNew());
    expect(column().scrollTop).toBe(0);
    await does(() => nav.showList());
    expect(column().scrollTop).toBe(1200);
    await press("9");
    await does(() => nav.showEdit("9"));
    expect(host.textContent).toContain("Edit 9");
    await does(() => nav.showDetail("9"));
    await does(() => nav.closePanel());
    expect(column().scrollTop).toBe(1200);
  });

  it("shows the row of the record where a save moved it, also where the list is read again only then", async () => {
    await open("/visits");
    scrollTo(1900);
    await press("14");
    order = ["14", ...order.filter((id) => id !== "14")];
    await does(() => nav.closePanel());
    expect(inSight("14")).toBe(true);

    // This one is cut by the foot of the window as it is pressed, and the list comes back no different.
    scrollTo(1900);
    await press("16");
    await does(() => nav.closePanel());
    expect(column().scrollTop).toBe(1900);
    order = ["16", ...order.filter((id) => id !== "16")];
    await does(redraw);
    expect(inSight("16")).toBe(true);
  });

  it("shows the row of a new record whose form closes to the list, which it says before it closes", async () => {
    await open("/visits");
    scrollTo(300);
    await does(() => nav.showNew());
    order = [...order, "new"];
    await does(() => {
      showRow("new");
      nav.showList();
    });
    expect(inSight("new")).toBe(true);
  });

  it("is left alone once the reader moved it", async () => {
    await open("/visits");
    scrollTo(1900);
    await press("14");
    await does(() => nav.closePanel());
    scrollTo(300);
    order = [...order, "20"];
    await does(redraw);
    expect(column().scrollTop).toBe(300);
  });

  it("shows the row of a record that was opened by its address, with no list before it", async () => {
    await open("/visits?id=17");
    await does(() => nav.closePanel());
    expect(inSight("17")).toBe(true);
  });

  it("opens at its top from another screen, and the way back finds a record and its list each at its place", async () => {
    await open("/visits");
    scrollTo(1900);
    await press("14");
    scrollTo(500);
    await does(() => history.push("/dashboard"));
    expect(column().scrollTop).toBe(0);
    await does(() => history.back());
    expect(host.textContent).toContain("Record 14");
    expect(column().scrollTop).toBe(500);
    await does(() => history.back());
    expect(column().scrollTop).toBe(1900);
    await does(() => history.push("/dashboard"));
    await does(() => history.push("/visits"));
    expect(column().scrollTop).toBe(0);
  });

  it("is not moved by a record that opens beside it", async () => {
    phone = false;
    await open("/visits");
    scrollTo(150);
    const list = host.querySelector("ul");
    await does(() => nav.showDetail("5"));
    expect(host.querySelector("ul")).toBe(list);
    expect(column().scrollTop).toBe(150);
  });
});
