import { act, createElement, useSyncExternalStore, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, type CrudNavigateOptions } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { CrudPage, type CrudPageNavigation } from "../crud-page";
import type { ConsoleSearch } from "../types";

/**
 * A list page handed no new or edit form, opened at an address that names one: the list or the
 * record is drawn, never an empty pane, and the address is replaced to match.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom answers no media query: the window is read as wider than a phone.
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined }));
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

/** A history of addresses that records each move as a push or a replace, as a browser's does. */
function createHistory(initial: ConsoleSearch) {
  const entries: ConsoleSearch[] = [initial];
  let index = 0;
  const listeners = new Set<() => void>();
  return {
    entries,
    get current() {
      return entries[index] as ConsoleSearch;
    },
    navigate(search: ConsoleSearch, options?: CrudNavigateOptions) {
      const next = Object.fromEntries(Object.entries(search).filter(([, value]) => value !== undefined)) as ConsoleSearch;
      if (options?.replace) entries[index] = next;
      else {
        entries.splice(index + 1);
        entries.push(next);
        index += 1;
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

type Forms = { readonly renderNew?: (nav: CrudPageNavigation) => ReactNode; readonly renderEdit?: (id: string, nav: CrudPageNavigation) => ReactNode };

function Screen({ history, forms }: { history: ReturnType<typeof createHistory>; forms: Forms }) {
  const search = useSyncExternalStore(history.subscribe, () => history.current);
  return createElement(CrudPage, {
    spec: { title: "Cards" },
    search,
    onNavigate: history.navigate,
    presentation: "panel",
    renderList: () => createElement("div", { "data-testid": "list" }, "rows"),
    renderDetail: (id) => createElement("div", { "data-testid": "record" }, `Card ${id}`),
    ...forms,
  });
}

async function open(search: ConsoleSearch, forms: Forms = {}) {
  const history = createHistory(search);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root?.render(createElement(UIProvider, { children: createElement(Screen, { history, forms }) })));
  await act(async () => undefined);
  return history;
}

const find = (id: string) => host?.querySelector(`[data-testid="${id}"]`);
/** The list stands alone: the framework draws the room under its last row only while no pane is open beside it. */
const listAlone = () => host?.querySelector('[data-panel="list"] > div[aria-hidden]') != null;

describe("a page with no forms", () => {
  it("opens the list alone for ?mode=new and replaces the address", async () => {
    const history = await open({ mode: "new", tab: "all" });
    expect(find("list")).not.toBeNull();
    expect(find("record")).toBeNull();
    expect(listAlone()).toBe(true);
    expect(history.current).toEqual({ tab: "all" });
    expect(history.entries).toHaveLength(1);
  });

  it("opens the record for ?id=…&mode=edit and replaces the address", async () => {
    const history = await open({ id: "12", mode: "edit" });
    expect(find("record")?.textContent).toBe("Card 12");
    expect(listAlone()).toBe(false);
    expect(history.current).toEqual({ id: "12" });
    expect(history.entries).toHaveLength(1);
  });
});

describe("a page with its forms", () => {
  const forms: Forms = {
    renderNew: () => createElement("div", { "data-testid": "new-form" }, "New card"),
    renderEdit: (id) => createElement("div", { "data-testid": "edit-form" }, `Edit ${id}`),
  };

  it("opens the forms as addressed and moves no address", async () => {
    const fresh = await open({ mode: "new" }, forms);
    expect(find("new-form")?.textContent).toBe("New card");
    expect(fresh.current).toEqual({ mode: "new" });
    act(() => root?.unmount());
    host?.remove();
    const edit = await open({ id: "12", mode: "edit" }, forms);
    expect(find("edit-form")?.textContent).toBe("Edit 12");
    expect(edit.current).toEqual({ id: "12", mode: "edit" });
    expect(edit.entries).toHaveLength(1);
  });
});
