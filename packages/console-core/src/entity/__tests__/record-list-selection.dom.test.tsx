import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider, useCrudList, type ListHook } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import features from "../locales/features/en.json";
import { RecordList, type RecordColumn } from "../record-list";
import type { RecordBulkAction } from "../record-list-types";

/**
 * What an action on the selected rows receives: the records the reader ticked, whatever the list did
 * since. The ticks were row positions once, and a delete asked about rows of the next page.
 */

interface Row {
  readonly id: string;
  readonly name: string;
}

const PEOPLE: readonly Row[] = ["Alpha", "Beta", "Gamma", "Delta"].map((name) => ({ id: name.toLowerCase(), name }));
const columns: readonly RecordColumn<Row>[] = [{ key: "name", header: "Name", field: "name" }];

let root: Root | undefined;
let host: HTMLElement | undefined;
let rows: readonly Row[] = PEOPLE;

beforeAll(async () => {
  await adapter.initialize();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  rows = PEOPLE;
  document.body.innerHTML = "";
  localStorage.clear();
});

const useRows: ListHook<Row> = (params) => {
  const { page, limit } = ((params ?? {}) as { pagination: { page: number; limit: number } }).pagination;
  return { data: rows.slice((page - 1) * limit, page * limit), total: rows.length, isLoading: false, error: null };
};

function Harness({ actions }: { readonly actions: readonly RecordBulkAction<Row>[] }) {
  const list = useCrudList(useRows, { defaultPageSize: 2 });
  return (
    <div>
      <button type="button" data-testid="next" onClick={() => list.pagination.setPage(2)} />
      <RecordList<Row> list={list} rowId={(row) => row.id} columns={columns} cardBreakpoint={false} bulkActions={actions} />
    </div>
  );
}

const adapter = new I18nextAdapter({
  defaultLocale: "en",
  fallbackLocale: "en",
  locales: [{ code: "en", name: "English", englishName: "English" }],
  resources: { en: { "console-entity-ui/features": features as Record<string, unknown> } },
});

function draw(actions: readonly RecordBulkAction<Row>[]) {
  host ??= document.body.appendChild(document.createElement("div"));
  root ??= createRoot(host);
  act(() => root!.render(createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: createElement(Harness, { actions }) }) })));
}

const boxes = () => [...document.querySelectorAll<HTMLElement>("tbody input[type=checkbox], tbody [role=checkbox]")];
const press = (element: HTMLElement) => act(() => element.click());
const verb = (label: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find((button) => button.textContent === label)!;
const ticked = () => boxes().map((box) => (box instanceof HTMLInputElement ? box.checked : box.getAttribute("aria-checked") === "true"));

describe("the rows an action of several receives", () => {
  it("are none of the next page", () => {
    const run = vi.fn();
    draw([{ label: "Erase", run }]);
    press(boxes()[0]!);
    press(boxes()[1]!);
    expect(ticked()).toEqual([true, true]);
    press(document.querySelector<HTMLElement>("[data-testid=next]")!);
    expect(ticked()).toEqual([false, false]);
  });

  it("are the ticked ones after a new record came in over them", () => {
    const run = vi.fn();
    draw([{ label: "Erase", run }]);
    press(boxes()[0]!);
    rows = [{ id: "new", name: "New" }, ...PEOPLE];
    draw([{ label: "Erase", run }]);
    expect(ticked()).toEqual([false, true]);
    press(verb("Erase"));
    expect(run.mock.calls[0]![0]).toEqual([PEOPLE[0]]);
  });

  it("stay ticked under an action that asks first, until it lets them go", () => {
    let letGo: (() => void) | undefined;
    draw([{ label: "Erase", run: (_rows, done) => void (letGo = done) }]);
    press(boxes()[1]!);
    press(verb("Erase"));
    expect(ticked()).toEqual([false, true]);
    act(() => letGo!());
    expect(ticked()).toEqual([false, false]);
  });

  it("are let go once an action is done, and kept where it could do nothing", () => {
    draw([
      { label: "Refuse", run: () => ({ message: "Nothing to do", tone: "warning" }) },
      { label: "Apply", run: () => ({ message: "Done" }) },
    ]);
    press(boxes()[0]!);
    press(verb("Refuse"));
    expect(ticked()).toEqual([true, false]);
    press(verb("Apply"));
    expect(ticked()).toEqual([false, false]);
  });
});
