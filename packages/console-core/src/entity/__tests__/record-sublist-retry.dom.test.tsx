import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { AccessProvider } from "@simplix-react/access/react";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider, useCrudList, type ListHook } from "@simplix-react/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ChangeHistoryTable } from "../../identity/change-history";
import type { ChangeHistoryRead } from "../../identity/change-history-read";
import features from "../locales/features/en.json";
import { SubList } from "../record-detail-sublist";

/**
 * What a reader inside a record does about a read that failed. A list on a screen of its own offers to read again beside
 * the sentence; one inside a record drew the sentence alone, and leaving the record was the only way to ask again.
 */

interface Row {
  readonly id: string;
  readonly purpose: string;
}

/** What the server answers next, and how often it was asked again. */
const server = { error: null as Error | null, isPaused: false, rows: [] as readonly Row[], refetch: vi.fn() };
const useVisits: ListHook<Row> = () => ({ data: [...server.rows], total: server.rows.length, isLoading: false, error: server.error, isPaused: server.isPaused, refetch: server.refetch });

function VisitsTab() {
  const list = useCrudList<Row>(useVisits, { stateMode: "server" });
  return createElement(SubList, { list: { list, rowId: (row: Row) => row.id, columns: [{ key: "purpose", header: "Purpose", field: "purpose" }], empty: { title: "No visits" } }, count: undefined });
}

const adapter = new I18nextAdapter({
  defaultLocale: "en",
  fallbackLocale: "en",
  locales: [{ code: "en", name: "English", englishName: "English" }],
  resources: { en: { "console-entity-ui/features": features as Record<string, unknown>, "simplix/ui": { common: { retry: "Try again" }, list: { error: "The list was not read." } } } },
});

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(async () => {
  await adapter.initialize();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // The list measures itself; the test document lays nothing out.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

beforeEach(() => {
  Object.assign(server, { error: null, isPaused: false, rows: [], refetch: vi.fn() });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

const client = new QueryClient();
const policy = { can: () => true, subscribe: () => () => undefined, rehydrate: () => undefined };

function draw(child: ReturnType<typeof createElement>): void {
  act(() =>
    root?.render(
      createElement(AccessProvider, {
        policy: policy as never,
        children: createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: createElement(QueryClientProvider, { client }, child) }) }),
      }),
    ),
  );
}

const again = () => [...(host?.querySelectorAll("button") ?? [])].find((one) => one.textContent === "Try again");

describe("a list inside a record whose read failed", () => {
  it("says so and reads again when it is asked to", () => {
    server.error = new Error("503");
    draw(createElement(VisitsTab));

    expect(host?.textContent).toContain("The list was not read.");
    act(() => again()?.click());
    expect(server.refetch).toHaveBeenCalledOnce();
  });

  it("offers it over a read that waits for the connection too", () => {
    server.isPaused = true;
    draw(createElement(VisitsTab));

    expect(again()).toBeDefined();
  });

  it("offers nothing where the server answered that there is none", () => {
    draw(createElement(VisitsTab));

    expect(host?.textContent).toContain("No visits");
    expect(again()).toBeUndefined();
  });
});

describe("the change history of a record whose read failed", () => {
  it("is asked for again from its tab", () => {
    const refresh = vi.fn(async () => undefined);
    draw(createElement(ChangeHistoryTable, { history: { isError: true, entityType: "Pet", refresh } as unknown as ChangeHistoryRead }));

    act(() => again()?.click());
    expect(refresh).toHaveBeenCalledOnce();
  });
});
