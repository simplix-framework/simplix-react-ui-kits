import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { CrudList, UIProvider, type UseCrudListResult } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { PanelList } from "../../layout/panel-list";
import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";
import { RecordList, type RecordColumn } from "../record-list";
import { NOTICED_WAIT_MS } from "../use-waited-long";
import { ANSWER_PAUSE_MS } from "../list-wait";

/**
 * A changed search, chip, sort or page keeps the rows it had until the server answers. A wait long
 * enough to be noticed is told: the rows step back, the total they no longer state is unknown, and a
 * screen reader hears it once. An answer that comes before that changes nothing on the way.
 */

interface Row {
  readonly id: string;
  readonly name: string;
}

const rows: readonly Row[] = [
  { id: "a", name: "Alpha" },
  { id: "b", name: "Beta" },
];
const columns: readonly RecordColumn<Row>[] = [{ key: "name", header: "Name", field: "name" }];
const noop = () => undefined;

type State = Partial<Pick<UseCrudListResult<Row>, "data" | "error" | "emptyReason" | "isReadingAnew" | "isCountingAnew">>;

/** A server's list of 45 rows on its first page, answered. */
function listOf(state: State = {}): UseCrudListResult<Row> {
  return {
    data: [...rows],
    isLoading: false,
    error: null,
    isPaused: false,
    failureCount: 0,
    filters: {
      search: "", setSearch: noop, values: {}, setValue: noop, setValues: noop, setAll: noop, clear: noop, apply: noop,
      isPending: false, isLoading: false, committedValues: {}, commitValue: noop, commitValues: noop,
    },
    sort: { field: null, direction: "asc", setSort: noop, toggleSort: noop },
    pagination: { page: 1, pageSize: 20, total: 45, totalPages: 3, setPage: noop, setPageSize: noop },
    selection: { selected: new Set(), toggle: noop, toggleAll: noop, clear: noop, isSelected: () => false },
    emptyReason: null,
    ...state,
  } as UseCrudListResult<Row>;
}

/** The changed question on its way: another chip, whose rows are other rows, or another page of the same ones. */
const NARROWED: State = { isReadingAnew: true, isCountingAnew: true };
const TURNED: State = { isReadingAnew: true, isCountingAnew: false };

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // A DOM without layout measures nothing; the list's width observers only need to exist.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.useFakeTimers();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

const adapter = new I18nextAdapter({
  defaultLocale: "en",
  fallbackLocale: "en",
  locales: [{ code: "en", name: "English", englishName: "English" }],
  resources: { en: { "console-entity-ui/features": en as Record<string, unknown> } },
});

beforeAll(() => adapter.initialize());

const render = (list: ReactElement) => act(() => root.render(createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: list }) })));

const draw = (state: State = {}, onRowClick?: (row: Row) => void) =>
  render(createElement(RecordList<Row>, { rows: [], list: listOf(state), columns, rowId: (row) => row.id, onRowClick, cardBreakpoint: false }));

const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const said = () => host.querySelector('[role="status"]')?.textContent;
const table = () => host.querySelector('[data-slot="crud-list-view"]');
const totalKnown = () => host.querySelector('[data-part="list-total-badge"]')?.getAttribute("aria-busy") !== "true";
const names = () => [...host.querySelectorAll("tbody tr")].map((row) => row.textContent);

describe("a list whose changed question has not been answered", () => {
  it("changes nothing before the wait can be noticed", () => {
    draw();
    draw(NARROWED);
    pass(NOTICED_WAIT_MS - 1);
    expect(said()).toBe("");
    expect(table()?.getAttribute("aria-busy")).toBeNull();
    expect(totalKnown()).toBe(true);
    draw({ data: [rows[1]!] });
    pass(NOTICED_WAIT_MS * 2);
    expect(said()).toBe("");
    expect(totalKnown()).toBe(true);
  });

  it("keeps the rows, sets them back, tells no total and says once that the list is being read", () => {
    const opened = vi.fn();
    draw({}, opened);
    draw(NARROWED, opened);
    pass(NOTICED_WAIT_MS);
    expect(names()).toEqual(["Alpha", "Beta"]);
    expect(table()?.getAttribute("aria-busy")).toBe("true");
    expect(table()?.getAttribute("data-busy")).toBe("true");
    expect(totalKnown()).toBe(false);
    expect(said()).toBe(en.recordList.readingAnew);
    // The busy table's own words are held back by a screen reader, so the line stands outside it.
    expect(table()?.contains(host.querySelector('[role="status"]'))).toBe(false);
    act(() => host.querySelectorAll<HTMLElement>("tbody tr")[1]!.click());
    expect(opened).toHaveBeenCalledWith(rows[1]);
  });

  it("offers no page of the question before while its total is unknown", () => {
    draw();
    const numbered = () => [...host.querySelectorAll('[data-slot="crud-list-page-button"][data-numbered="true"]')].map((button) => button.textContent);
    expect(numbered()).toEqual(["1", "2", "3"]);
    draw(NARROWED);
    pass(NOTICED_WAIT_MS);
    expect(numbered().filter((page) => page !== "1")).toEqual([]);
  });

  it("keeps the total a turned page or a changed sort leaves as it is", () => {
    draw();
    draw(TURNED);
    pass(NOTICED_WAIT_MS);
    expect(table()?.getAttribute("aria-busy")).toBe("true");
    expect(said()).toBe(en.recordList.readingAnew);
    expect(totalKnown()).toBe(true);
  });

  it("is one wait however often the question changes before the answer", () => {
    draw();
    draw(NARROWED);
    pass(NOTICED_WAIT_MS - 100);
    draw({ ...NARROWED });
    pass(100);
    expect(said()).toBe(en.recordList.readingAnew);
  });

  it("draws the answer at once, and waits afresh for the next one", () => {
    draw();
    draw(NARROWED);
    pass(NOTICED_WAIT_MS);
    draw({ data: [rows[1]!] });
    expect(names()).toEqual(["Beta"]);
    expect(said()).toBe("");
    expect(table()?.getAttribute("aria-busy")).toBeNull();
    draw({ ...NARROWED, data: [rows[1]!] });
    expect(said()).toBe("");
    pass(NOTICED_WAIT_MS);
    expect(said()).toBe(en.recordList.readingAnew);
  });

  it("leaves a read that failed to say so itself", () => {
    draw();
    draw(NARROWED);
    pass(NOTICED_WAIT_MS);
    draw({ data: [], error: new Error("HTTP 500"), emptyReason: "error" });
    expect(said()).toBe("");
    expect(table()).toBeNull();
  });

  it("says that nothing matches of an answered question alone", () => {
    draw({ data: [], emptyReason: "no-filter" });
    expect(table()).toBeNull();
    draw({ ...NARROWED, data: [], emptyReason: "no-filter" });
    pass(NOTICED_WAIT_MS);
    // The skeleton of a first read: nothing was kept, and nothing is known.
    expect(table()).not.toBeNull();
    expect(names().join("")).toBe("");
  });

  it("is told by the list of a panel in the same way", () => {
    const panel = (state: State) =>
      render(
        createElement(PanelList<Row>, {
          list: listOf(state),
          filters: [],
          emptyState: { title: "None" },
          children: createElement(CrudList.Column<Row>, { field: "name", header: "Name" }),
        }),
      );
    panel(NARROWED);
    expect(said()).toBe("");
    expect(totalKnown()).toBe(true);
    pass(NOTICED_WAIT_MS);
    expect(names()).toEqual(["Alpha", "Beta"]);
    expect(table()?.getAttribute("aria-busy")).toBe("true");
    expect(totalKnown()).toBe(false);
    expect(said()).toBe(en.recordList.readingAnew);
    panel({ data: [rows[1]!] });
    expect(said()).toBe("");
    expect(totalKnown()).toBe(true);
  });

  it("has its line in every language of the kit", () => {
    for (const words of [ko, en, ja]) expect(words.recordList.readingAnew).toBeTruthy();
  });
});

describe("the answer to a changed question", () => {
  const base = listOf();
  const pages = (total: number, page = 1) => ({ ...base.pagination, total, page, totalPages: Math.max(1, Math.ceil(total / 20)) });
  const searched = (search: string, state: Partial<UseCrudListResult<Row>> = {}) => ({ ...state, filters: { ...base.filters, search } }) as State;
  const turned = (page: number, state: Partial<UseCrudListResult<Row>> = {}) => ({ ...state, pagination: pages(45, page) }) as State;

  it("is said once it was read, by its number and its page, and nothing of the first draw", () => {
    draw();
    pass(ANSWER_PAUSE_MS * 2);
    expect(said()).toBe("");
    draw(searched("al", NARROWED));
    pass(ANSWER_PAUSE_MS);
    expect(said()).toBe(en.recordList.readingAnew);
    draw(searched("al", { data: [rows[0]!], pagination: pages(1) }));
    expect(said()).toBe("");
    pass(ANSWER_PAUSE_MS);
    expect(said()).toBe("1 result");
    draw(turned(2));
    pass(ANSWER_PAUSE_MS);
    expect(said()).toBe("Page 2 of 3, 45 results");
  });

  it("is said of a changed sort too, whose number is the same", () => {
    draw(turned(1));
    draw({ ...turned(1), sort: { ...base.sort, field: "name" } } as State);
    pass(ANSWER_PAUSE_MS);
    expect(said()).toBe("Page 1 of 3, 45 results");
    draw({ ...turned(1), sort: { ...base.sort, field: "name", direction: "desc" } } as State);
    expect(said()).toBe("");
    pass(ANSWER_PAUSE_MS);
    expect(said()).toBe("Page 1 of 3, 45 results");
  });

  it("is said of the last word alone while the reader types", () => {
    draw();
    draw(searched("a", { pagination: pages(12) }));
    pass(ANSWER_PAUSE_MS - 100);
    draw(searched("al", { data: [], emptyReason: "no-search", pagination: pages(0) }));
    pass(ANSWER_PAUSE_MS - 100);
    expect(said()).toBe("");
    pass(100);
    expect(said()).toBe("No results.");
  });

  it("is not said of a filter that moved by itself, as a cutoff does that follows the clock", () => {
    const at = (minute: number, asked = "silent") => ({ readersQuestion: asked, filters: { ...base.filters, committedValues: { before: String(minute) } } }) as State;
    draw(at(10));
    draw(at(11));
    pass(ANSWER_PAUSE_MS * 2);
    expect(said()).toBe("");
    draw(at(11, "every kiosk"));
    pass(ANSWER_PAUSE_MS);
    expect(said()).toBe("Page 1 of 3, 45 results");
  });

  it("is not said again where rows come and go by themselves, or a read failed once", () => {
    draw();
    draw(searched("al"));
    pass(ANSWER_PAUSE_MS);
    expect(said()).toBe("Page 1 of 3, 45 results");
    draw(searched("al", { pagination: pages(46) }));
    expect(said()).toBe("");
    draw(searched("al"));
    pass(ANSWER_PAUSE_MS * 2);
    expect(said()).toBe("");
  });

  it("is not said of the same question read again, nor of a read that failed", () => {
    draw();
    draw({ pagination: pages(46) } as State);
    pass(ANSWER_PAUSE_MS * 2);
    expect(said()).toBe("");
    draw(searched("al", { data: [], error: new Error("HTTP 500"), emptyReason: "error" }));
    pass(ANSWER_PAUSE_MS * 2);
    expect(said()).toBe("");
  });
});
