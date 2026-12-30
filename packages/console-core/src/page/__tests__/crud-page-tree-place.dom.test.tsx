import { act, createElement, Fragment, useMemo, useSyncExternalStore } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory } from "@tanstack/react-router";
import { createTanstackListPlaces, ListPlaceProvider, PageHeaderProvider, UIProvider } from "@simplix-react/ui";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { RecordTree } from "../../entity/record-tree";
import { useRecordTreeMoves } from "../../entity/record-tree-moves";
import { ConsoleContentColumn } from "../../shell/content-column";
import { useShowSavedRow } from "../../shell/scroll-places";
import { CrudPage, type CrudPageNavigation } from "../crud-page";
import type { ConsoleSearch } from "../types";

/**
 * How a page's tree stands once the record that took its place on a phone is closed. The page, the tree, the column, the
 * history and the store of the places are the real ones, so the tree is taken away and drawn anew.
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

interface Unit {
  readonly id: string;
  readonly name: string;
  readonly children: Unit[];
}
const unit = (id: string, ...children: Unit[]): Unit => ({ id, name: id, children });
/** Two levels stand open at first, so the squads of the teams do not. */
const UNITS = [unit("company", unit("sales", unit("team", unit("squad")), unit("crew", unit("shift"))), unit("plant", unit("line"))), unit("partner", unit("office"))];

/** The units with `child` under `parent`, taken away from where it stood before. */
const within = (parent: string, child: string, units: Unit[] = UNITS): Unit[] =>
  units.filter(({ id }) => id !== child).map((one) => ({ ...one, children: [...within(parent, child, one.children), ...(one.id === parent ? [unit(child)] : [])] }));

let root: Root | undefined;
let host: HTMLElement;
let phone: boolean;
let nav: CrudPageNavigation;
/** What the server answers, and how a page says what it saved. */
let units: Unit[];
let showRow: (id: string) => void;
let scrolls: ReturnType<typeof vi.fn<() => void>>;

function Page() {
  showRow = useShowSavedRow();
  // The tree is read again before the write answers, as it is where a mutation waits for what it made stale.
  const onMove = async (id: string, parent: string | null) => answered(within(parent!, id));
  const moves = useRecordTreeMoves<Unit>({ rows: units, idField: "id", childrenField: "children", parentField: "name", nameOf: (row) => row.name, onMove, labels: { reorder: "Reorder", move: "Move" } });
  const page = createElement(CrudPage, {
    spec: { title: "Units" },
    search: Object.fromEntries(new URLSearchParams(useAddress().search)) as ConsoleSearch,
    onNavigate: (search) => {
      const said = Object.entries(search).filter(([, value]) => value !== undefined) as [string, string][];
      history.push(`/units${said.length > 0 ? `?${new URLSearchParams(said)}` : ""}`);
    },
    presentation: "panel",
    renderList: (handed) => {
      nav = handed;
      return createElement(RecordTree<Unit>, { rows: units, columns: [{ key: "name", field: "name", header: "Name" }], idField: "id", childrenField: "children", searchFields: ["name"], viewKey: "unit", activeRowId: handed.selectedId, actions: moves.actions });
    },
    renderDetail: (id, handed) => {
      nav = handed;
      return createElement("article", null, `Record ${id}`);
    },
    renderNew: (handed) => {
      nav = handed;
      return createElement("form", null, "New");
    },
  });
  return createElement(Fragment, null, page, moves.dialogs);
}
function Console() {
  const places = useMemo(() => createTanstackListPlaces(history), []);
  useMemo(() => places.follow(), [places]);
  return createElement(ListPlaceProvider, { store: places }, createElement(ConsoleContentColumn, null, useAddress().pathname === "/units" ? createElement(Page) : createElement("p", null, "Dashboard")));
}

const does = async (what: () => void) => {
  await act(async () => what());
  await act(async () => void (await new Promise((done) => setTimeout(done, 0))));
};
const client = new QueryClient();
const drawn = () => createElement(QueryClientProvider, { client }, createElement(UIProvider, { children: createElement(PageHeaderProvider, null, createElement(Console)) }));
async function open(address: string) {
  history = createMemoryHistory({ initialEntries: [address] });
  root = createRoot(host);
  await does(() => root?.render(drawn()));
}
const rows = () => [...host.querySelectorAll<HTMLElement>('[data-testid^="tree-row-"]')].map((row) => row.dataset.testid!.replace("tree-row-", "")).join(" ");
const fold = (id: string) => does(() => host.querySelector<HTMLElement>(`[data-testid="tree-row-${id}"] button`)!.click());
const OPENS_AT = "company sales team crew plant line partner office";
const CLOSES: [string, () => void][] = [
  ["the button", () => nav.closePanel()],
  ["the phone's back", () => history.back()],
];

/** The server has another answer, and the page is drawn again with it. */
const answered = (next: Unit[]) => {
  units = next;
  root?.render(drawn());
};

beforeEach(() => {
  phone = true;
  units = UNITS;
  host = document.createElement("div");
  document.body.append(host);
  // jsdom has no layout to bring a row into: which one was asked for is all there is to tell.
  scrolls = vi.fn<() => void>();
  HTMLElement.prototype.scrollIntoView = scrolls;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query.includes("max-width: 767px"), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
});
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  root = undefined;
  vi.unstubAllGlobals();
});

it.each(CLOSES)("stands with the rows the reader had unfolded and folded, when closed by %s", async (_, close) => {
  await open("/units");
  expect(rows()).toBe(OPENS_AT);
  await fold("team");
  await fold("plant");
  const left = "company sales team squad crew plant partner office";
  expect(rows()).toBe(left);
  for (const id of ["squad", "office"]) {
    await does(() => nav.showDetail(id));
    expect(host.textContent).toContain(`Record ${id}`);
    expect(rows()).toBe("");
    await does(close);
    expect(rows()).toBe(left);
  }
});

it("stands as it was left after another screen, and anew where it is opened from the menu", async () => {
  await open("/units");
  await fold("company");
  await does(() => history.push("/dashboard"));
  expect(rows()).toBe("");
  await does(() => history.back());
  expect(rows()).toBe("company partner office");
  await does(() => history.push("/dashboard"));
  await does(() => history.push("/units"));
  expect(rows()).toBe(OPENS_AT);
});

it("shows the row of the record the page was opened at, once that record is closed, and leaves its way open", async () => {
  await open("/units?id=squad");
  expect(rows()).toBe("");
  await does(() => nav.closePanel());
  const left = "company sales team squad crew plant line partner office";
  expect(rows()).toBe(left);
  await does(() => nav.showDetail("office"));
  await does(() => nav.closePanel());
  expect(rows()).toBe(left);
});

it("shows the row of that record beside it where the two stand side by side, and folds nothing as it is closed", async () => {
  phone = false;
  await open("/units?id=squad");
  const row = host.querySelector('[data-testid="tree-row-squad"]');
  expect(row).not.toBeNull();
  await does(() => nav.closePanel());
  expect(host.querySelector('[data-testid="tree-row-squad"]')).toBe(row);
});

/** How a record is saved: made or moved under `parent`, the page going on to the record or straight to the tree. */
const saves = {
  record: (id: string, parent: string) => {
    nav.showDetail(id);
    answered(within(parent, id));
  },
  read: (id: string, parent: string) => {
    answered(within(parent, id));
    nav.showDetail(id);
  },
  tree: (id: string, parent: string) => {
    showRow(id);
    nav.showList();
    answered(within(parent, id));
  },
};

it.each([
  ["made", "team", "crew"],
  ["made where nobody had unfolded", "line", "crew"],
])("shows the row of a record that was %s once its record is closed on a phone, and leaves the other folds alone", async (_, parent, folded) => {
  await open("/units");
  await fold("plant");
  await fold(folded);
  const left = "company sales team crew shift plant partner office";
  expect(rows()).toBe(left);
  await does(() => nav.showNew());
  await does(() => saves.record("made", parent));
  await does(() => nav.closePanel());
  expect(rows()).toBe(parent === "team" ? left.replace("team", "team squad made") : left.replace("plant", "plant line made"));
});

it("shows the row of a record that was moved under a folded one, and of a new one whose form closes to the tree", async () => {
  await open("/units");
  await fold("plant");
  await does(() => nav.showDetail("office"));
  await does(() => saves.record("office", "crew"));
  await does(() => nav.closePanel());
  expect(rows()).toBe("company sales team crew shift office plant partner");
  await does(() => nav.showNew());
  await does(() => saves.tree("made", "plant"));
  expect(rows()).toBe("company sales team crew shift plant line made partner office");
  // A fold made by hand stands from then on, whichever record is closed.
  await fold("plant");
  await does(() => nav.showDetail("sales"));
  await does(() => nav.closePanel());
  expect(rows()).toBe("company sales team crew shift plant partner office");
});

it.each(Object.entries(saves))("shows the row of a new record beside the tree on a wide window, saved by way of the %s", async (_, save) => {
  phone = false;
  await open("/units");
  await fold("crew");
  await fold("plant");
  await does(() => nav.showNew());
  await does(() => save("made", "team"));
  expect(rows()).toBe("company sales team squad made crew shift plant partner office");
  await fold("team");
  await does(() => answered([...units]));
  expect(rows()).toBe("company sales team crew shift plant partner office");
});

/** The rows that are scrolled to over the next frames, which is where the list stands when its width is back. */
const scrolledTo = async () => {
  scrolls.mockClear();
  await act(async () => void (await new Promise((done) => setTimeout(done, 60))));
  return [...new Set(scrolls.mock.contexts.map((row) => (row as HTMLElement).dataset.testid!.replace("tree-row-", "")))];
};

it("scrolls to the row of a new record whose form closes to the tree beside it, not to the record opened before", async () => {
  phone = false;
  await open("/units");
  await does(() => nav.showDetail("office"));
  await does(() => nav.closePanel());
  expect(await scrolledTo()).toEqual(["office"]);
  await does(() => nav.showNew());
  scrolls.mockClear();
  await does(() => saves.tree("made", "team"));
  expect(scrolls.mock.contexts.some((row) => (row as HTMLElement).dataset.testid === "tree-row-made")).toBe(true);
  expect(await scrolledTo()).toEqual(["made"]);
});

it.each([
  ["beside the tree", false],
  ["on a phone", true],
])("scrolls once to a record that was moved %s", async (_, narrow) => {
  phone = narrow;
  await open("/units");
  scrolls.mockClear();
  await does(() => showRow("office"));
  await does(() => answered(within("team", "office")));
  // Named under its old parent, and moved once the tree was read again.
  expect(scrolls.mock.contexts.map((row) => (row as HTMLElement).dataset.testid)).toEqual(["tree-row-office", "tree-row-office"]);
  expect(await scrolledTo()).toEqual([]);
});

it("scrolls to the record that closes beside the tree, whichever was moved while it was open", async () => {
  phone = false;
  await open("/units");
  await does(() => nav.showDetail("line"));
  await does(() => showRow("crew"));
  await does(() => nav.closePanel());
  expect(await scrolledTo()).toEqual(["line"]);
});

it("gives the focus back to the button of the record that was moved under a folded one, and scrolls to it", async () => {
  phone = false;
  await open("/units");
  await fold("company");
  expect(rows()).toBe("company partner office");
  const opener = () => [...host.querySelectorAll<HTMLElement>('[data-testid="tree-row-office"] button')].at(-1)!;
  const pressed = opener();
  pressed.focus();
  await does(() => pressed.click());
  const press = (name: RegExp) => does(() => [...document.querySelectorAll<HTMLElement>("[role=dialog] button")].find((one) => name.test(one.textContent ?? ""))!.click());
  await press(/^company$/);
  scrolls.mockClear();
  await press(/move$/i);
  expect(document.querySelector("[role=dialog]")).toBeNull();
  expect(rows()).toBe("company sales team crew plant line office partner");
  expect(opener()).toBe(pressed);
  expect(document.activeElement).toBe(pressed);
  expect((scrolls.mock.contexts.at(-1) as HTMLElement).dataset.testid).toBe("tree-row-office");
});

it("scrolls to the record of the address where the page is opened at it, and not on the way back", async () => {
  phone = false;
  await open("/units?id=squad");
  expect(scrolls.mock.contexts.map((row) => (row as HTMLElement).dataset.testid)).toContain("tree-row-squad");
  await does(() => history.push("/dashboard"));
  scrolls.mockClear();
  await does(() => history.back());
  expect(rows()).toContain("squad");
  expect(await scrolledTo()).toEqual([]);
});

it("leaves the fold over the open record alone on the way back from another screen", async () => {
  phone = false;
  await open("/units");
  await does(() => nav.showDetail("line"));
  await fold("plant");
  await does(() => history.push("/dashboard"));
  await does(() => history.back());
  expect(rows()).toBe("company sales team crew plant partner office");
});
