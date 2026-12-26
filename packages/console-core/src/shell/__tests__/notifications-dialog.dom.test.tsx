import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ConsoleNotificationsDialog, type ConsoleNotificationsDialogProps } from "../notifications-dialog";
import { NotificationMessageRows } from "../notifications-list";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

type Props = ConsoleNotificationsDialogProps<"all" | "unread", "today" | "week", "any" | "visit">;

let redraw: (next: Partial<Props>) => void;

function draw(props: Partial<Props>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const base: Props = {
    open: true,
    onOpenChange: () => undefined,
    title: "Received",
    read: { label: "Read state", options: [{ key: "all", label: "All" }, { key: "unread", label: "Unread" }], value: "all", onChange: () => undefined },
    period: { label: "Period", options: [{ key: "today", label: "Today" }, { key: "week", label: "7 days" }], value: "week", onChange: () => undefined },
    messages: [],
    empty: "No messages",
    pagination: { page: 1, totalPages: 0, range: "0 / 0", previous: "Previous", next: "Next", onPageChange: () => undefined },
  };
  redraw = (next) => act(() => root?.render(createElement(UIProvider, { children: createElement(ConsoleNotificationsDialog<"all" | "unread", "today" | "week", "any" | "visit">, { ...base, ...next }) })));
  redraw(props);
  return document.body;
}

describe("ConsoleNotificationsDialog", () => {
  it("names itself, offers the read state and the period, and says so when no message matches", () => {
    const onRead = vi.fn();
    const drawn = draw({ read: { label: "Read state", options: [{ key: "all", label: "All" }, { key: "unread", label: "Unread" }], value: "all", onChange: onRead }, note: "Kept 90 days" });
    expect(drawn.querySelector('[data-slot="console-notifications-dialog-title"]')?.textContent).toBe("Received");
    expect(drawn.textContent).toContain("No messages");
    expect(drawn.textContent).toContain("Kept 90 days");
    act(() => ([...drawn.querySelectorAll('[role="tablist"][aria-label="Read state"] [role="tab"]')][1] as HTMLButtonElement).click());
    expect(onRead).toHaveBeenCalledWith("unread");
  });

  it("draws a message whole, which the bell's list cuts at two lines", () => {
    const message = { key: "n1", title: "Visit host changed", body: "One. Two. Three.", onOpen: () => undefined };
    const drawn = draw({ messages: [message], pagination: { page: 1, totalPages: 1, range: "1-1 / 1", previous: "Previous", next: "Next", onPageChange: () => undefined } });
    const body = () => drawn.querySelector('[data-slot="console-notifications-body"]')?.getAttribute("data-whole");
    expect(body()).toBe("true");
    act(() => root?.render(createElement(UIProvider, { children: createElement(NotificationMessageRows, { messages: [message] }) })));
    expect(body()).toBe("false");
  });

  it("leads to the message it was opened for, once, also where its page is read after the opening", () => {
    const messages = ["n1", "n2", "n3"].map((key) => ({ key, title: key, onOpen: () => undefined }));
    const rowOf = (key: string) => [...document.querySelectorAll<HTMLElement>('[data-slot="console-notifications-message"]')].find((row) => row.textContent === key)!;
    const pagination = { page: 1, totalPages: 1, range: "1-3 / 3", previous: "Previous", next: "Next", onPageChange: () => undefined };
    draw({ shown: "n3", messages, pagination });
    expect(rowOf("n3").contains(document.activeElement)).toBe(true);
    expect([rowOf("n3").dataset.shown, rowOf("n1").dataset.shown]).toEqual(["true", "false"]);
    act(() => root?.unmount());
    host?.remove();

    const drawn = draw({ shown: "n3", messages: [], messagesUnread: { text: "Reading" }, pagination });
    expect(drawn.querySelector('[role="dialog"]')).toBe(document.activeElement);
    redraw({ shown: "n3", messages, pagination });
    expect(rowOf("n3").contains(document.activeElement)).toBe(true);
    // The focus the reader moved on stays where it is.
    act(() => rowOf("n1").querySelector("button")!.focus());
    redraw({ shown: "n3", messages: [...messages], pagination });
    expect(rowOf("n1").contains(document.activeElement)).toBe(true);
  });

  it("lists the messages with a removing press each, and chooses a kind", () => {
    const onRemove = vi.fn();
    const onKind = vi.fn();
    const drawn = draw({
      messages: [{ key: "n1", title: "Visit approved", group: "Today", unread: true, onOpen: () => undefined, remove: { label: "Delete", onClick: onRemove } }],
      kinds: { label: "Kind", options: [{ value: "any", label: "Any" }, { value: "visit", label: "Visits" }], value: "any", onChange: onKind },
      pagination: { page: 1, totalPages: 1, range: "1-1 / 1", previous: "Previous", next: "Next", onPageChange: () => undefined },
    });
    expect(drawn.querySelector('[data-slot="console-notifications-group"]')?.textContent).toBe("Today");
    act(() => (drawn.querySelector('button[aria-label="Delete"]') as HTMLButtonElement).click());
    expect(onRemove).toHaveBeenCalledTimes(1);
    act(() => ([...drawn.querySelectorAll("button")].find((one) => one.textContent === "Visits") as HTMLButtonElement).click());
    expect(onKind).toHaveBeenCalledWith("visit");
  });

  it("says that the page was not read in the place of the empty words, with no range and no pages at the foot", () => {
    const retry = vi.fn();
    const drawn = draw({ note: "Kept 90 days", messagesUnread: { text: "Could not load", retry: { label: "Try again", onClick: retry } }, settleAll: { label: "Mark all read", onClick: () => undefined } });
    expect(drawn.querySelector('[role="status"]')?.textContent).toBe("Could not load" + "Try again");
    expect(drawn.textContent).not.toContain("No messages");
    expect(drawn.textContent).not.toContain("Mark all read");
    expect(drawn.textContent).toContain("Kept 90 days");
    expect(drawn.querySelector('[data-slot="console-notifications-dialog-pager"]')).toBeNull();
    act(() => (drawn.querySelector('[role="status"] button') as HTMLButtonElement).click());
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("keeps the messages and the pages that stand under the line that says they were not read again", () => {
    const drawn = draw({
      messages: [{ key: "n1", title: "Visit approved", onOpen: () => undefined }],
      messagesUnread: { text: "Loading" },
      pagination: { page: 1, totalPages: 1, range: "1-1 / 1", previous: "Previous", next: "Next", onPageChange: () => undefined },
    });
    expect(drawn.querySelector('[data-slot="console-notifications-dialog-list"]')?.textContent).toBe("Loading" + "Visit approved");
    expect(drawn.querySelector('[data-slot="console-notifications-dialog-pager"]')?.textContent).toContain("1-1 / 1");
  });

  it("moves between pages from the foot and says how many the page holds", () => {
    const onPage = vi.fn();
    const drawn = draw({ pagination: { page: 1, totalPages: 2, range: "1-20 / 24", previous: "Previous", next: "Next", onPageChange: onPage } });
    const pager = drawn.querySelector('[data-slot="console-notifications-dialog-pager"]');
    expect(pager?.textContent).toBe("1-20 / 24" + "1 / 2");
    expect((pager?.querySelector('button[aria-label="Previous"]') as HTMLButtonElement).disabled).toBe(true);
    act(() => (pager?.querySelector('button[aria-label="Next"]') as HTMLButtonElement).click());
    expect(onPage).toHaveBeenCalledWith(2);
  });
});
