import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider, useCrudList, type ListHook } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import features from "../locales/features/en.json";
import { RecordList, type RecordColumn } from "../record-list";

/**
 * A list that leads with a state draws the column that names the row first once its pane is narrow
 * (`leadsBelow`), and in its place in a wide one. A column that folds (`foldsInto`) is stated under the value it names
 * while the pane has no room for it.
 */

interface Row {
  readonly id: string;
  readonly status: string;
  readonly name: string;
  readonly expires: string;
}

const ROWS: readonly Row[] = [
  { id: "1", status: "Active", name: "Alpha", expires: "18:00" },
  { id: "2", status: "Ended", name: "Beta", expires: "" },
];
const columns: readonly RecordColumn<Row>[] = [
  { key: "standing", header: "Status", field: "status" },
  { key: "name", header: "Name", field: "name", keep: true, hideable: false, leadsBelow: 440 },
  { key: "expires", header: "Expires", field: "expires", minTableWidth: 440, foldsInto: "standing" },
];

let width = 1200;
let root: Root | undefined;
let host: HTMLElement | undefined;

const adapter = new I18nextAdapter({
  defaultLocale: "en",
  fallbackLocale: "en",
  locales: [{ code: "en", name: "English", englishName: "English" }],
  resources: { en: { "console-entity-ui/features": features as Record<string, unknown> } },
});

beforeAll(async () => {
  await adapter.initialize();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // The pane's width as the observer reports it.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      readonly #tell: ResizeObserverCallback;
      constructor(tell: ResizeObserverCallback) {
        this.#tell = tell;
      }
      observe(target: Element) {
        this.#tell([{ target, contentRect: { width } as DOMRectReadOnly } as ResizeObserverEntry], this as unknown as ResizeObserver);
      }
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  localStorage.clear();
});

const useRows: ListHook<Row> = () => ({ data: [...ROWS], total: ROWS.length, isLoading: false, error: null });

function Harness() {
  const list = useCrudList(useRows, { defaultPageSize: 20 });
  return <RecordList<Row> list={list} rowId={(row) => row.id} columns={columns} cardBreakpoint={false} />;
}

function headsAt(at: number): (string | undefined)[] {
  width = at;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() => root!.render(<I18nProvider adapter={adapter}><UIProvider><Harness /></UIProvider></I18nProvider>));
  return [...host.querySelectorAll("thead th")].map((head) => head.textContent?.trim()).filter((text) => text === "Status" || text === "Name");
}

describe("the column that names a row in a narrow list", () => {
  it("stands first under its width", () => {
    expect(headsAt(300)).toEqual(["Name", "Status"]);
  });

  it("stands where it was declared in a wide list", () => {
    expect(headsAt(900)).toEqual(["Status", "Name"]);
  });
});

describe("a column that folds in a narrow list", () => {
  const cells = () => [...(host?.querySelectorAll("tbody td") ?? [])].map((cell) => cell.textContent);

  it("is stated under the value of the column it names", () => {
    headsAt(300);
    expect(cells()).toEqual(["Alpha", "ActiveExpires 18:00", "Beta", "Ended"]);
  });

  it("is a column of its own in a wide list", () => {
    headsAt(900);
    expect(cells().slice(0, 3)).toEqual(["Active", "Alpha", "18:00"]);
  });
});
