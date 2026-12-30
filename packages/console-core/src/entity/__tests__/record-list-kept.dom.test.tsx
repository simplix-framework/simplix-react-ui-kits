import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { adaptOrvalList, UIProvider, useCrudList } from "@simplix-react/ui";
import { onlineManager, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import notice from "../../layout/locales/notice/en.json";
import { createConsoleQueryClient } from "../../shell/query-client";
import { RecordList, type RecordColumn } from "../record-list";

/**
 * A list whose rows were read and could not be read again, under the console's own query client: the
 * rows stay in use, the total and the pager keep their figures, and one line over the rows says as of
 * when they stand. It comes only once the read has given up, and goes by itself with the next answer.
 */

interface Row {
  readonly id: string;
  readonly name: string;
}
type Page = { content: Row[]; totalElements: number };

const PAGE: Page = { content: [{ id: "a", name: "Alpha" }, { id: "b", name: "Beta" }], totalElements: 45 };
const NEXT: Page = { content: [{ id: "c", name: "Gamma" }, ...PAGE.content], totalElements: 46 };
const columns: readonly RecordColumn<Row>[] = [{ key: "name", header: "Name", field: "name" }];
const noAnswer = () => Promise.reject(new TypeError("Failed to fetch"));

const read = vi.fn<() => Promise<Page>>();
const useRows = adaptOrvalList<Row>(((params: unknown, options: { query: object }) => useQuery({ queryKey: ["/rows", params], queryFn: read, ...options.query })) as never);

const adapter = new I18nextAdapter({
  defaultLocale: "en",
  fallbackLocale: "en",
  locales: [{ code: "en", name: "English", englishName: "English" }],
  resources: { en: { "console-layout-ui/notice": notice as Record<string, unknown> } },
});

const opened = vi.fn();
function Rows() {
  const list = useCrudList<Row>(useRows, { stateMode: "server" });
  return createElement(RecordList<Row>, { rows: [], list, columns, rowId: (row) => row.id, onRowClick: opened, cardBreakpoint: false });
}

let root: Root;
let host: HTMLElement;
let client: ReturnType<typeof createConsoleQueryClient>;

beforeAll(() => adapter.initialize());

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.useFakeTimers();
  read.mockReset().mockResolvedValue(PAGE);
  opened.mockReset();
  client = createConsoleQueryClient();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  client.clear();
  host.remove();
  onlineManager.setOnline(true);
  vi.useRealTimers();
});

/** Lets the reads on their way answer; the one more try a failed read is given comes a second after it. */
const pass = (ms = 0) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const askAgain = async () => {
  await act(async () => void client.refetchQueries());
  await pass();
};
async function open() {
  await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: createElement(Rows) }) }))));
  await pass();
}

const line = () => host.querySelector('[data-slot="alert-banner"]');
const names = () => [...host.querySelectorAll("tbody tr")].map((row) => row.textContent);
const total = () => host.querySelector('[data-part="list-total-badge"]');
const pages = () => [...host.querySelectorAll('[data-slot="crud-list-page-button"][data-numbered="true"]')].map((button) => button.textContent);

describe("a list that could not be read again", () => {
  it("keeps its rows, its total and its pages under one line with the way to ask again", async () => {
    await open();
    expect(line()).toBeNull();
    const figures = [total()?.textContent, pages()];
    read.mockImplementation(noAnswer);
    await askAgain();
    await pass(1500);
    expect(names()).toEqual(["Alpha", "Beta"]);
    expect(line()?.textContent).toMatch(/^This could not be refreshed\. What you see was loaded at .+\.Try again$/);
    expect([total()?.textContent, pages()]).toEqual(figures);
    expect(total()?.getAttribute("aria-busy")).not.toBe("true");
    act(() => host.querySelectorAll<HTMLElement>("tbody tr")[1]!.click());
    expect(opened).toHaveBeenCalledWith(PAGE.content[1]);
    // The line stands ahead of the rows it is about.
    expect(line()!.compareDocumentPosition(host.querySelector("tbody")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    read.mockResolvedValue(NEXT);
    await act(async () => line()!.querySelector("button")!.click());
    await pass();
    expect(line()).toBeNull();
    expect(names()).toEqual(["Gamma", "Alpha", "Beta"]);
  });

  it("says nothing of a read that answers at its second try", async () => {
    await open();
    read.mockImplementationOnce(noAnswer);
    await askAgain();
    expect(read).toHaveBeenCalledTimes(2);
    expect(line()).toBeNull();
    await pass(1500);
    expect(read).toHaveBeenCalledTimes(3);
    expect(line()).toBeNull();
  });

  it("stands still while the read is asked again and fails again", async () => {
    await open();
    read.mockImplementation(noAnswer);
    await askAgain();
    await pass(1500);
    const [stood, words] = [line(), line()?.textContent];
    await askAgain();
    expect(line()).toBe(stood);
    await pass(1500);
    expect(line()).toBe(stood);
    expect(line()?.textContent).toBe(words);
  });

  it("goes by itself once the browser is online again", async () => {
    await open();
    read.mockImplementation(noAnswer);
    act(() => onlineManager.setOnline(false));
    await askAgain();
    await pass(1500);
    expect(line()).not.toBeNull();
    read.mockResolvedValue(NEXT);
    await act(async () => onlineManager.setOnline(true));
    await pass();
    expect(line()).toBeNull();
    expect(names()).toEqual(["Gamma", "Alpha", "Beta"]);
  });

  it("leaves a list with no row to keep to the sentence in the table's place", async () => {
    read.mockImplementation(noAnswer);
    await open();
    await pass(1500);
    expect(line()).toBeNull();
    expect(total()?.getAttribute("aria-busy")).toBe("true");
  });
});

describe("rows a screen read by itself, whose read failed", () => {
  const draw = async (props: Partial<Parameters<typeof RecordList<Row>>[0]>) => {
    await act(async () => root.render(createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: createElement(RecordList<Row>, { rows: [], columns, rowId: (row) => row.id, cardBreakpoint: false, ...props }) }) })));
  };

  it("says so in the table's place with the retry, where the list would draw loading rows for good", async () => {
    const onRetry = vi.fn();
    await draw({ rowsFailure: { onRetry } });
    expect(line()).toBeNull();
    const [again] = [...host.querySelectorAll("button")].filter((button) => button.textContent?.includes("common.retry") || button.textContent?.includes("Try again"));
    act(() => again!.click());
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("keeps the rows of an earlier answer under the line", async () => {
    const onRetry = vi.fn();
    await draw({ rows: PAGE.content, rowsFailure: { onRetry, at: Date.now() } });
    expect(names()).toEqual(["Alpha", "Beta"]);
    expect(line()?.textContent).toMatch(/loaded at \d\d:\d\d\./);
    act(() => line()!.querySelector("button")!.click());
    expect(onRetry).toHaveBeenCalledOnce();
    await draw({ rows: PAGE.content });
    expect(line()).toBeNull();
  });
});
