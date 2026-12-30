import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryFallback, UIProvider, dismissAllErrors, useErrorStore } from "@simplix-react/ui";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordDetail } from "../../entity/record-detail";
import { createConsoleQueryClient } from "../../shell/query-client";
import { CrudPage, type CrudPagePresentation } from "../crud-page";

/**
 * A pane whose record did not come back: the form and the record both say why under the page's title,
 * with the way back, and nothing else tells it a second time.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;
const onNavigate = vi.fn();

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined }));
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  document.body.replaceChildren();
  dismissAllErrors();
  onNavigate.mockReset();
  root = undefined;
  host = undefined;
});

/** An error as the HTTP client hands it back. */
const answered = (status: number) => Object.assign(new Error("refused"), { status });

type Read = () => Promise<{ name: string }>;
const useCard = (id: string, read: Read, meta?: Record<string, unknown>) => useQuery({ queryKey: [`/api/v1/cards/${id}/edit`], queryFn: read, retry: false, meta });

/** A form as the generator lays it down: nothing but the fallback until its record is read. */
function CardForm({ id, read }: { id: string; read: Read }) {
  const { data, isLoading } = useCard(id, read);
  if (isLoading || !data) return createElement(QueryFallback, { isLoading });
  return createElement("div", { "data-testid": "form" }, data.name);
}

function CardDetail({ id, read, onClose }: { id: string; read: Read; onClose: () => void }) {
  const { data, isLoading, isError } = useCard(id, read, { suppressErrorDialog: true });
  return createElement(RecordDetail, {
    title: data?.name ?? "Card",
    isLoading,
    notices: isError ? [{ key: "read-failed", tone: "danger", title: "This card could not be read" }] : [],
    sections: [{ key: "about", title: "About the card", fields: [] }],
    edit: { label: "Edit" },
    onClose,
  });
}

/** The failures the error dialog would draw, as the last render read them. */
let told: readonly unknown[] = [];
function Told() {
  told = useErrorStore();
  return null;
}

let pageClient = createConsoleQueryClient();

async function open(read: Read, { mode = "edit", presentation = "dialog" }: { mode?: "edit" | "view"; presentation?: CrudPagePresentation } = {}) {
  pageClient = createConsoleQueryClient();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const page = createElement(CrudPage, {
    spec: { title: "Visitor cards" },
    search: mode === "edit" ? { id: "nope", mode: "edit" } : { id: "nope" },
    onNavigate,
    presentation,
    renderList: () => createElement("div", { "data-testid": "list" }, "rows"),
    renderDetail: (id, nav) => createElement(CardDetail, { id, read, onClose: nav.closePanel }),
    renderEdit: (id) => createElement(CardForm, { id, read }),
  });
  const shown: ReactNode = createElement(QueryClientProvider, { client: pageClient }, createElement(UIProvider, { children: [createElement(Told, { key: "told" }), createElement("div", { key: "page" }, page)] }));
  await act(async () => root?.render(shown));
  await settle();
}
const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 0))));

// With no translation adapter the kit's words are their keys.
const pane = () => document.body.querySelector('[data-testid="crud-detail"]');
const button = (name: string) => [...(pane()?.querySelectorAll("button") ?? [])].find((one) => (one.getAttribute("aria-label") ?? one.textContent?.trim()) === name);
const title = () => pane()?.querySelector("h2")?.textContent;

describe("a form whose record is not there", () => {
  it.each(["dialog", "panel", "drawer", "page"] as const)("says so under the page's title with the way back, as a %s", async (presentation) => {
    await open(() => Promise.reject(answered(404)), { presentation });
    expect(title()).toBe("Visitor cards");
    expect(pane()?.textContent).toContain("unreadable.absentTitle");
    // The server answered: a second read answers the same.
    expect(button("unreadable.retry")).toBeUndefined();
    await act(async () => button("common.close")?.click());
    expect(onNavigate).toHaveBeenCalled();
    expect(onNavigate.mock.lastCall?.[0]).not.toHaveProperty("id", "nope");
  });

  it("says so for the envelope a SimpliX controller answers in place of a 404", async () => {
    await open(() => Promise.reject(Object.assign(new Error("Card not found"), { status: 400, type: "FAILURE" })));
    expect(pane()?.textContent).toContain("unreadable.absentTitle");
    expect(button("unreadable.retry")).toBeUndefined();
  });

  it("is told by the pane alone, never by the error dialog over it", async () => {
    await open(() => Promise.reject(answered(404)));
    expect(told).toEqual([]);
  });

  it("says that a record is out of the reader's range as its own answer", async () => {
    await open(() => Promise.reject(answered(403)));
    expect(pane()?.textContent).toContain("unreadable.deniedTitle");
    expect(button("unreadable.retry")).toBeUndefined();
  });
});

describe("a form whose record could not be read", () => {
  it("offers to read again and draws the form once the read answers", async () => {
    const read = vi.fn<Read>().mockRejectedValueOnce(answered(500)).mockResolvedValue({ name: "Card 1" });
    await open(read);
    expect(pane()?.textContent).toContain("unreadable.failedTitle");
    await act(async () => button("unreadable.retry")?.click());
    await settle();
    expect(document.body.querySelector('[data-testid="form"]')?.textContent).toBe("Card 1");
  });

  it("keeps the title and the way back while the record is on its way", async () => {
    await open(() => new Promise(() => undefined));
    expect(title()).toBe("Visitor cards");
    expect(button("common.close")).toBeTruthy();
    expect(pane()?.querySelector('[data-slot="query-fallback-spinner"]')).not.toBeNull();
    expect(pane()?.textContent).not.toContain("unreadable.");
  });
});

describe("a pane its screen drew nothing for", () => {
  it.each([{ id: "nope" }, { id: "nope", mode: "edit" as const }])("says that the record is not there, at %o", async (search) => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    const page = createElement(CrudPage, { spec: { title: "Visitor cards" }, search, onNavigate, presentation: "panel", renderList: () => null, renderDetail: () => null, renderEdit: () => null });
    await act(async () => root?.render(createElement(QueryClientProvider, { client: createConsoleQueryClient() }, createElement(UIProvider, { children: page }))));
    expect(title()).toBe("Visitor cards");
    expect(pane()?.textContent).toContain("unreadable.absentTitle");
    expect(button("common.close")).toBeTruthy();
  });
});

describe("a record that is not there", () => {
  it("says so in place of its sections and its actions", async () => {
    await open(() => Promise.reject(answered(404)), { mode: "view" });
    expect(title()).toBe("Card");
    expect(pane()?.textContent).toContain("unreadable.absentTitle");
    expect(pane()?.textContent).not.toContain("About the card");
    expect(pane()?.textContent).not.toContain("This card could not be read");
    expect(button("Edit")).toBeUndefined();
    expect(button("common.close")).toBeTruthy();
  });

});

describe("a record that was read and could not be read again", () => {
  const keptLine = () => pane()?.querySelector('[data-part="console-kept-read"]');
  async function openThenFail(status: number) {
    const read = vi.fn<Read>().mockResolvedValueOnce({ name: "Card 1" }).mockRejectedValue(answered(status));
    await open(read, { mode: "view" });
    expect(keptLine()).toBeNull();
    await act(async () => void (await pageClient.refetchQueries()));
    await settle();
    return read;
  }

  it("stays with its sections and its verbs under the line that says so, with the retry, and never says it could not be read", async () => {
    const read = await openThenFail(500);
    expect(title()).toBe("Card 1");
    expect(pane()?.textContent).toContain("About the card");
    expect(button("Edit")).toBeTruthy();
    expect(pane()?.textContent).not.toContain("This card could not be read");
    expect(keptLine()?.textContent).toContain("kept.readAt");
    read.mockResolvedValue({ name: "Card 1 again" });
    await act(async () => button("kept.retry")?.click());
    await settle();
    expect(title()).toBe("Card 1 again");
    expect(keptLine()).toBeNull();
  });

  it.each([404, 403])("says that a record a colleague deleted or took out of reach is gone (%s), and offers no retry", async (status) => {
    await openThenFail(status);
    expect(pane()?.textContent).toContain("About the card");
    expect(keptLine()?.textContent).toContain("kept.endedReadAt");
    expect(button("kept.retry")).toBeUndefined();
  });
});
