import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { AccessProvider } from "@simplix-react/access/react";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider } from "@simplix-react/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { PeekHost, registerPeek } from "../../peek";
import features from "../locales/features/en.json";
import { SubList } from "../record-detail-sublist";
import type { RecordListProps } from "../record-list";
import { registerReferenceLookup } from "../reference-state";

/** A row of a record's tab that stands for another record: the press opens that record, or the row's own window where it cannot. */

interface Row {
  readonly id: string;
  readonly when: string;
  readonly purpose: string;
}

const rows: readonly Row[] = [
  { id: "v-1", when: "2026-12-24 11:20", purpose: "Boiler check" },
  { id: "v-2", when: "2026-12-23 09:00", purpose: "Delivery" },
];

const list: RecordListProps<Row> = {
  rows,
  rowId: (row) => row.id,
  columns: [
    { key: "state", header: "State", value: () => ({ badge: { label: "Approved" } }) },
    { key: "when", header: "Starts", field: "when" },
    { key: "purpose", header: "Purpose", field: "purpose" },
  ],
};

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(async () => {
  await adapter.initialize();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // The list measures itself; the test document lays nothing out.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  registerPeek("subVisit", (target) => createElement("output", { "data-peek": target.id }, target.name));
  registerReferenceLookup("subVisit", { find: async (ids) => ids, access: { kind: "permission", group: "VISIT", action: "view" } });
});

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

/** A console whose catalog calls the entity of the rows 「Visit」. */
const adapter = new I18nextAdapter({
  defaultLocale: "en",
  fallbackLocale: "en",
  locales: [{ code: "en", name: "English", englishName: "English" }],
  resources: { en: { "console-entity-ui/features": features as Record<string, unknown>, "entity/subVisit": { _label: "Visit" } } },
});

const client = new QueryClient();

function draw(props: Partial<RecordListProps<Row>>, allowed = true): void {
  const policy = { can: () => allowed, subscribe: () => () => undefined, rehydrate: () => undefined };
  act(() =>
    root?.render(
      createElement(AccessProvider, {
        policy: policy as never,
        children: createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: createElement(PeekHost, { children: createElement(QueryClientProvider, { client }, createElement(SubList, { list: { ...list, ...props }, count: rows.length })) }) }) }),
      }),
    ),
  );
}

const pressRow = (text: string) => {
  const cell = [...(host?.querySelectorAll("td") ?? [])].find((one) => one.textContent?.includes(text));
  act(() => cell?.dispatchEvent(new MouseEvent("click", { bubbles: true })));
};
const peeked = () => host?.querySelector("[data-peek]");
const windowed = () => document.querySelector("[role=dialog]");
const triggers = () => [...(host?.querySelectorAll("tbody button") ?? [])];

const rowRecord = (row: Row) => ({ kind: "subVisit", id: row.id, name: row.purpose });

describe("a row of a record's tab that names its record", () => {
  it("opens that record's peek on a press, and no window that repeats the row", () => {
    draw({ rowRecord });
    pressRow("Boiler check");
    expect(peeked()?.getAttribute("data-peek")).toBe("v-1");
    expect(peeked()?.textContent).toBe("Boiler check");
    expect(windowed()).toBeNull();
  });

  it("carries one control a row, on its first text, named by the record it opens and what that is", () => {
    draw({ rowRecord });
    expect(triggers().map((one) => [one.textContent, one.getAttribute("aria-label")])).toEqual([
      ["2026-12-24 11:20", "2026-12-24 11:20, Boiler check, Visit"],
      ["2026-12-23 09:00", "2026-12-23 09:00, Delivery, Visit"],
    ]);
    act(() => triggers()[1]?.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(peeked()?.getAttribute("data-peek")).toBe("v-2");
  });

  it("tells a record that gives no name by the row's first text", () => {
    draw({ rowRecord: (row) => ({ kind: "subVisit", id: row.id }) });
    expect(triggers()[0]?.getAttribute("aria-label")).toBe("2026-12-24 11:20, Visit");
    pressRow("Boiler check");
    expect(peeked()?.textContent).toBe("2026-12-24 11:20");
  });

  it("leaves a text that opens another record as it is, and carries the way on the next", () => {
    const columns = [{ key: "who", header: "Visitor", value: (row: Row) => ({ link: "Kim", onClick: () => undefined, check: { kind: "person", id: `p-${row.id}`, gone: {} as never } }) }, ...list.columns];
    draw({ rowRecord, columns });
    expect(triggers().slice(0, 2).map((one) => one.textContent)).toEqual(["Kim", "2026-12-24 11:20"]);
  });

  it("keeps the row's own window where the screen names no record", () => {
    draw({ rowRecord: (row) => (row.id === "v-1" ? undefined : rowRecord(row)) });
    pressRow("Boiler check");
    expect(peeked()).toBeNull();
    expect(windowed()?.textContent).toContain("Boiler check");
    expect(triggers()).toHaveLength(1);
  });

  it("keeps the row's own window for a kind the app registered no peek for", () => {
    draw({ rowRecord: (row) => ({ kind: "subUnknown", id: row.id, name: row.purpose }) });
    pressRow("Delivery");
    expect(peeked()).toBeNull();
    expect(windowed()?.textContent).toContain("Delivery");
    expect(triggers()).toHaveLength(0);
  });

  it("keeps the row's own window for a reader who may not read that kind", () => {
    draw({ rowRecord }, false);
    pressRow("Boiler check");
    expect(peeked()).toBeNull();
    expect(windowed()?.textContent).toContain("Boiler check");
    expect(triggers()).toHaveLength(0);
  });

  it("states the row in its own window as the list holds it now, and keeps one the list let go", () => {
    draw({});
    pressRow("Delivery");
    draw({ rows: [rows[0]!, { ...rows[1]!, purpose: "Delivery moved" }] });
    expect(windowed()?.textContent).toContain("Delivery moved");
    draw({ rows: [rows[0]!] });
    expect(windowed()?.textContent).toContain("2026-12-23 09:00");
  });

  it("leaves a list that names no record as it was", () => {
    draw({});
    expect(triggers()).toHaveLength(0);
    pressRow("Delivery");
    expect(windowed()?.textContent).toContain("Delivery");
  });
});
