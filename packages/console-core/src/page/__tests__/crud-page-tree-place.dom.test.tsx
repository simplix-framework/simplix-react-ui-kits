import { act, createElement, useMemo, useSyncExternalStore } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryHistory } from "@tanstack/react-router";
import { createTanstackListPlaces, ListPlaceProvider, PageHeaderProvider, UIProvider } from "@simplix-react/ui";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { RecordTree } from "../../entity/record-tree";
import { ConsoleContentColumn } from "../../shell/content-column";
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

let root: Root | undefined;
let host: HTMLElement;
let phone: boolean;
let nav: CrudPageNavigation;

function Page() {
  return createElement(CrudPage, {
    spec: { title: "Units" },
    search: Object.fromEntries(new URLSearchParams(useAddress().search)) as ConsoleSearch,
    onNavigate: (search) => {
      const said = Object.entries(search).filter(([, value]) => value !== undefined) as [string, string][];
      history.push(`/units${said.length > 0 ? `?${new URLSearchParams(said)}` : ""}`);
    },
    presentation: "panel",
    renderList: (handed) => {
      nav = handed;
      return createElement(RecordTree<Unit>, { rows: UNITS, columns: [{ key: "name", field: "name", header: "Name" }], idField: "id", childrenField: "children", searchFields: ["name"], viewKey: "unit", activeRowId: handed.selectedId });
    },
    renderDetail: (id, handed) => {
      nav = handed;
      return createElement("article", null, `Record ${id}`);
    },
  });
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
async function open(address: string) {
  history = createMemoryHistory({ initialEntries: [address] });
  root = createRoot(host);
  await does(() => root?.render(createElement(UIProvider, { children: createElement(PageHeaderProvider, null, createElement(Console)) })));
}
const rows = () => [...host.querySelectorAll<HTMLElement>('[data-testid^="tree-row-"]')].map((row) => row.dataset.testid!.replace("tree-row-", "")).join(" ");
const fold = (id: string) => does(() => host.querySelector<HTMLElement>(`[data-testid="tree-row-${id}"] button`)!.click());
const OPENS_AT = "company sales team crew plant line partner office";
const CLOSES: [string, () => void][] = [
  ["the button", () => nav.closePanel()],
  ["the phone's back", () => history.back()],
];

beforeEach(() => {
  phone = true;
  host = document.createElement("div");
  document.body.append(host);
  // jsdom has no layout to bring a row into.
  HTMLElement.prototype.scrollIntoView = () => undefined;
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
