import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it, vi } from "vitest";

import type { RecordDetailProps, RecordTabList } from "../record-detail";
import { chosenTabList, openingTabList, tabListCount, tabListsCount } from "../record-tab-lists";

// The detail's import graph reads the browser's storage when it loads, and this suite renders on the server.
vi.hoisted(() => {
  const items = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value), removeItem: (key: string) => void items.delete(key) },
  });
});
const { RecordDetail } = await import("../record-detail");

interface Row {
  readonly id: string;
  readonly name: string;
}

function rowsList(key: string, label: string, names: readonly string[], extra: Partial<RecordTabList> = {}): RecordTabList {
  return {
    key,
    label,
    list: { rows: names.map((name, index) => ({ id: `${key}-${index}`, name })), rowId: (row: Row) => row.id, columns: [{ key: "name", header: "Name", field: "name" }] },
    ...extra,
  };
}

const grants = rowsList("grants", "Grants", ["Grant marker"]);
const documents = rowsList("documents", "Documents", ["Document one", "Document two", "Document three"], { verbs: [{ label: "Add document", onClick: () => undefined }] });

function html(props: Partial<RecordDetailProps>): string {
  return renderToStaticMarkup(createElement(UIProvider, { children: createElement(RecordDetail, { title: "Record", ...props }) }));
}

describe("the count of a tab's list", () => {
  it("is the count the screen gave, else the rows the list holds", () => {
    expect(tabListCount(grants)).toBe(1);
    expect(tabListCount({ ...grants, count: 7 })).toBe(7);
  });

  it("sums into the tab's figure only once every list is known", () => {
    expect(tabListsCount([grants, documents])).toBe(4);
    const answering = { ...grants, list: { ...grants.list, rows: undefined, list: { isLoading: true, pagination: { total: 0 } } } } as unknown as RecordTabList;
    expect(tabListsCount([answering, documents])).toBeUndefined();
  });

  it("is unknown for a list whose read failed, and where the screen says it does not know", () => {
    const read = (error: Error | null) =>
      ({ ...grants, list: { ...grants.list, rows: undefined, list: { isLoading: false, error, isPaused: false, failureCount: 0, data: [], pagination: { total: 0 } } } }) as unknown as RecordTabList;
    expect(tabListCount(read(new Error("refused")))).toBeUndefined();
    expect(tabListCount(read(null))).toBe(0);
    expect(tabListCount({ ...read(null), count: undefined })).toBeUndefined();
  });
});

describe("the list a tab keeps chosen", () => {
  it("is the reader's pick while it stands, else the screen's first choice, else the first", () => {
    expect(chosenTabList([grants, documents], "documents", undefined)?.key).toBe("documents");
    expect(chosenTabList([grants, documents], "gone", "documents")?.key).toBe("documents");
    expect(chosenTabList([grants, documents], undefined, "gone")?.key).toBe("grants");
    expect(chosenTabList([], undefined, undefined)).toBeUndefined();
  });
});

describe("the list a tab opens on where the screen names none", () => {
  const none = rowsList("requests", "Requests", []);

  it("is the first that holds rows, and the first of all while a count before it is not known", () => {
    expect(openingTabList([none, documents])).toBe("documents");
    expect(openingTabList([grants, documents])).toBe("grants");
    expect(openingTabList([none, none])).toBeUndefined();
    expect(openingTabList([{ ...none, count: undefined }, documents])).toBeUndefined();
  });

  it("draws it, and the list the screen names first where it names one", () => {
    expect(html({ tabs: [{ key: "account", label: "Account", lists: [none, documents] }] })).toContain("Document one");
    expect(html({ tabs: [{ key: "account", label: "Account", defaultList: "requests", lists: [none, documents] }] })).not.toContain("Document one");
  });
});

describe("a tab of several lists", () => {
  const tabs: RecordDetailProps["tabs"] = [{ key: "permits", label: "Permits", lists: [grants, documents] }];

  it("names each list with its count on one control and draws the chosen list alone", () => {
    const out = html({ tabs });
    expect(out).toContain('role="tablist"');
    expect(out).toContain('aria-label="Permits"');
    expect(out).toContain("Grants 1");
    expect(out).toContain("Documents 3");
    expect(out).toContain("Grant marker");
    expect(out).not.toContain("Document one");
  });

  it("opens on the screen's first choice with that list's verbs", () => {
    const out = html({ tabs: [{ key: "permits", label: "Permits", lists: [grants, documents], defaultList: "documents" }] });
    expect(out).toContain("Document one");
    expect(out).toContain("Add document");
    expect(out).not.toContain("Grant marker");
  });

  it("counts the lists' rows on the tab, unless the tab counts something of its own", () => {
    const strip = [...tabs, { key: "other", label: "Other" }];
    expect(html({ tabs: strip })).toMatch(/Permits[\s\S]*?>4</);
    expect(html({ tabs: [{ ...strip[0], count: 9 }, strip[1]] })).toMatch(/Permits[\s\S]*?>9</);
  });

  it("draws no figure on a tab whose count is null", () => {
    const out = html({ tabs: [{ key: "permits", label: "Permits", lists: [grants, documents], count: null }, { key: "other", label: "Other" }] });
    expect(out).not.toMatch(/Permits[\s\S]{0,400}?>4</);
  });

  it("draws one list without the control", () => {
    const out = html({ tabs: [{ key: "permits", label: "Permits", lists: [documents] }] });
    expect(out).not.toContain('role="tablist"');
    expect(out).toContain("Document one");
    expect(out).toContain("Add document");
  });
});
