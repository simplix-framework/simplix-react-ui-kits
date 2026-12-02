import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider, useCrudList, type ListHook } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import features from "../locales/features/en.json";
import { RecordList, type RecordColumn, type RecordListProps } from "../record-list";

/**
 * Cards have no header row to press, so a list drawn as cards offers the sort as a menu in its
 * toolbar: the sortable columns by their header and the two directions. It drives the list's own sort,
 * the one the table's headers drive, so the order chosen on the cards is the order the table shows
 * after the switch, and the table, which sorts from its headers, draws no such menu.
 *
 * <p>The cards are the list's grid view, which the framework turns on in an effect, so the list is
 * mounted under a real root and the framework checkout's DOM.
 */

interface Row {
  readonly id: string;
  readonly name: string;
  readonly status: string;
  readonly code: string;
}

const rows: readonly Row[] = [
  { id: "b", name: "Beta", status: "Open", code: "B-2" },
  { id: "a", name: "Alpha", status: "Closed", code: "A-1" },
  { id: "c", name: "Gamma", status: "Open", code: "C-3" },
];

const columns: readonly RecordColumn<Row>[] = [
  { key: "status", header: "Status", field: "status" },
  { key: "name", header: "Name", field: "name" },
  { key: "code", header: "Code", field: "code", sortable: false },
  { key: "note", header: "Note", value: (row) => `${row.name} note` },
];

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // A DOM without layout measures nothing; the list's width observers only need to exist.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  document.body.innerHTML = "";
  localStorage.clear();
});

const useRows: ListHook<Row> = () => ({ data: [...rows], total: rows.length, isLoading: false, error: null });

/** A screen's own list controller, opened sorted by a field no column sorts by (the stored order, a stamp). */
function ScreenSorted(props: Partial<RecordListProps<Row>>) {
  const list = useCrudList(useRows, { stateMode: "client", filterMode: "immediate", defaultSort: { field: "code", direction: "desc" } });
  return createElement(RecordList<Row>, { rows, columns, list, rowId: (row) => row.id, cardBreakpoint: false, features: { pagination: false }, ...props });
}

async function mount(props: Partial<RecordListProps<Row>> = {}, screenSorted = false) {
  const adapter = new I18nextAdapter({
    defaultLocale: "en",
    fallbackLocale: "en",
    locales: [{ code: "en", name: "English", englishName: "English" }],
    resources: { en: { "console-entity-ui/features": features as Record<string, unknown> } },
  });
  await adapter.initialize();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() =>
    root?.render(
      createElement(I18nProvider, {
        adapter,
        children: createElement(UIProvider, {
          children: screenSorted
            ? createElement(ScreenSorted, props)
            : createElement(RecordList<Row>, { rows, columns, rowId: (row) => row.id, cardBreakpoint: false, features: { pagination: false }, ...props }),
        }),
      }),
    ),
  );
}

const sortTrigger = () => host!.querySelector<HTMLButtonElement>("[data-part=console-record-list-sort]");

function press(trigger: HTMLElement) {
  // Radix opens a menu on the pointer's press, not on a click.
  act(() => {
    trigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, ctrlKey: false, pointerType: "mouse" }));
  });
}

const radioItems = () => [...document.body.querySelectorAll<HTMLElement>('[role="menu"] [role="menuitemradio"]')];
const item = (label: string) => radioItems().find((one) => one.textContent?.trim() === label)!;

function choose(label: string) {
  press(sortTrigger()!);
  act(() => item(label).click());
}

/** The names in the order the list draws them, read off the cards or the table's rows. */
const order = () => (host!.textContent ?? "").match(/Alpha|Beta|Gamma/g)?.filter((_, index, all) => all.indexOf(_) === index) ?? [];

describe("the sort of a list drawn as cards", () => {
  it("draws a sort menu in the toolbar of a list drawn as cards and none over the table", async () => {
    await mount({ presentation: "cards" });
    expect(sortTrigger()).not.toBeNull();
    act(() => root?.unmount());
    host?.remove();
    await mount({ presentation: "table" });
    expect(sortTrigger()).toBeNull();
  });

  it("offers the sortable columns by their header and both directions", async () => {
    await mount({ presentation: "cards" });
    press(sortTrigger()!);
    expect(radioItems().map((one) => one.textContent?.trim())).toEqual(["Status", "Name", "Ascending", "Descending"]);
  });

  it("reorders the cards by the column and direction chosen and names both on the button", async () => {
    await mount({ presentation: "cards" });
    expect(sortTrigger()!.getAttribute("aria-label")).toBe("Sort");
    choose("Name");
    expect(order()).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(sortTrigger()!.textContent).toContain("Sort: Name");
    expect(sortTrigger()!.getAttribute("aria-label")).toBe("Sort: Name, Ascending");
    choose("Descending");
    expect(order()).toEqual(["Gamma", "Beta", "Alpha"]);
    expect(sortTrigger()!.getAttribute("aria-label")).toBe("Sort: Name, Descending");
  });

  it("keeps the sort chosen on the cards when the reader switches to the table, and hides the menu there", async () => {
    await mount({ presentation: "cards" });
    choose("Name");
    choose("Descending");
    const tableButton = host!.querySelector<HTMLButtonElement>('[role="group"] button[aria-pressed="false"]')!;
    act(() => tableButton.click());
    expect(host!.querySelector("table")).not.toBeNull();
    expect(sortTrigger()).toBeNull();
    expect(order()).toEqual(["Gamma", "Beta", "Alpha"]);
  });

  it("turns the direction of a sort by a field no column offers, naming no column", async () => {
    await mount({ presentation: "cards" }, true);
    expect(order()).toEqual(["Gamma", "Beta", "Alpha"]);
    expect(sortTrigger()!.getAttribute("aria-label")).toBe("Sort: Descending");
    press(sortTrigger()!);
    expect(item("Ascending").getAttribute("aria-disabled")).toBeNull();
    act(() => item("Ascending").click());
    expect(order()).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(sortTrigger()!.getAttribute("aria-label")).toBe("Sort: Ascending");
  });

  it("opens from the keyboard and chooses a direction from it", async () => {
    await mount({ presentation: "cards" });
    choose("Name");
    const trigger = sortTrigger()!;
    act(() => trigger.focus());
    act(() => {
      trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull();
    act(() => {
      item("Descending").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(order()).toEqual(["Gamma", "Beta", "Alpha"]);
  });

  it("adds no toolbar group to a table list that has filters and nothing to lead with", async () => {
    await mount({ presentation: "table", filters: [{ kind: "text", field: "name", label: "Name" }], features: { pagination: false, count: false } });
    expect(host!.querySelector("[data-slot=crud-filter-bar-leading]")).toBeNull();
  });

  it("offers the sort on a card list that has no other toolbar item", async () => {
    await mount({ presentation: "cards", viewToggle: false, features: { pagination: false, count: false, search: false } });
    expect(sortTrigger()).not.toBeNull();
  });

  it("checks no direction while the list is not sorted", async () => {
    await mount({ presentation: "cards" });
    press(sortTrigger()!);
    expect(item("Ascending").getAttribute("aria-checked")).toBe("false");
    expect(item("Descending").getAttribute("aria-checked")).toBe("false");
  });
});
