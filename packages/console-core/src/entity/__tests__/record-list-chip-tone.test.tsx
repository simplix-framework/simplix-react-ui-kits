import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider, type UseCrudListResult } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { ConsoleProductProvider } from "../../identity/console-product";
import features from "../locales/features/en.json";
import { RecordList, type RecordColumn, type RecordListProps } from "../record-list";

// A product that chose toned chips (`ConsoleProduct.chips: "tone"`) draws a dot in each value's tone
// before the chip's label, the tones read from the list's column on the chipped field. A value with no
// tone, or a neutral one, draws no dot, and a product that chose nothing draws the chips as before.

interface Row {
  readonly id: string;
  readonly status: string;
}

const noop = () => undefined;
const list = {
  data: [],
  isLoading: false,
  error: null,
  isPaused: false,
  failureCount: 0,
  filters: {
    search: "", setSearch: noop, values: { "status.in": ["ACTIVE"] }, setValue: noop, setValues: noop, setAll: noop, clear: noop, apply: noop,
    isPending: false, isLoading: false, committedValues: { "status.in": ["ACTIVE"] }, commitValue: noop, commitValues: noop,
  },
  sort: { field: null, direction: "asc", setSort: noop, toggleSort: noop },
  pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1, setPage: noop, setPageSize: noop },
  selection: { selected: new Set(), toggle: noop, toggleAll: noop, clear: noop, isSelected: () => false },
  emptyReason: "no-data",
} as unknown as UseCrudListResult<Row>;

const columns: readonly RecordColumn<Row>[] = [
  { key: "status", header: "Status", field: "status", width: 96, tones: { ACTIVE: "success", SUSPENDED: "warning", RETIRED: "neutral" } },
];
const chips: RecordListProps<Row>["chips"] = {
  field: "status",
  options: [
    { value: "ACTIVE", label: "Active" },
    { value: "SUSPENDED", label: "Suspended" },
    { value: "RETIRED", label: "Retired" },
    { value: "DRAFT", label: "Draft" },
  ],
};

function draw(chipLook?: "plain" | "tone", counts?: Readonly<Record<string, number>>, adapter?: I18nextAdapter): string {
  const listed = createElement(RecordList<Row>, { rows: [], list, columns, rowId: (row) => row.id, chips: counts ? { ...chips!, counts } : chips, features: { search: false } });
  const product: ReactNode = chipLook
    ? createElement(ConsoleProductProvider, { subjects: {}, brand: null, chips: chipLook, children: listed })
    : listed;
  const drawn = createElement(UIProvider, { children: product });
  return renderToStaticMarkup(adapter ? createElement(I18nProvider, { adapter, children: drawn }) : drawn);
}

/** The chip button whose label starts with `label`, as markup. */
function chip(html: string, label: string): string {
  const found = new RegExp(`<button[^>]*data-slot="crud-chip-filter-chip"[^>]*>((?:(?!</button>).)*?${label}(?:(?!</button>).)*)</button>`).exec(html);
  if (!found) throw new Error(`no chip ${label}`);
  return found[1] ?? "";
}

describe("a chip row under a product that tones its chips", () => {
  const html = draw("tone");

  it("draws a dot in the value's tone before the label, hidden from assistive technology", () => {
    expect(chip(html, "Active")).toMatch(/^<span aria-hidden="true"[^>]*data-slot="console-record-chip-dot"[^>]*data-tone="success"[^>]*><\/span><span[^>]*>Active<\/span>$/);
    expect(chip(html, "Suspended")).toMatch(/data-slot="console-record-chip-dot"[^>]*data-tone="warning"/);
  });

  it("draws no dot for a neutral value or a value without a tone", () => {
    expect(chip(html, "Retired")).not.toContain("console-record-chip-dot");
    expect(chip(html, "Draft")).not.toContain("console-record-chip-dot");
  });

  it("keeps the lit chip pressed", () => {
    expect(html).toMatch(/<button[^>]*aria-pressed="true"[^>]*>[^]*?Active</);
  });
});

describe("a chip row under a product that names no chip look", () => {
  it("draws no dot, with or without a provider", () => {
    expect(draw()).not.toContain("console-record-chip-dot");
    expect(draw("plain")).not.toContain("console-record-chip-dot");
  });
});

describe("the count of a chip", () => {
  it("is grouped as the list's own count beside it is", async () => {
    const adapter = new I18nextAdapter({
      defaultLocale: "en",
      fallbackLocale: "en",
      locales: [{ code: "en", name: "English", englishName: "English" }],
      resources: { en: { "console-entity-ui/features": features as Record<string, unknown> } },
    });
    await adapter.initialize();
    const html = draw("plain", { ACTIVE: 3958, SUSPENDED: 7 }, adapter);
    expect(chip(html, "Active")).toContain("3,958");
    expect(chip(html, "Suspended")).toContain("7");
  });
});
