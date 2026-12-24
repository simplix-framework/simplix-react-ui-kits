import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ConsoleNotificationsList, waitingAreas, type ConsoleNotificationsListProps, type NotificationArea } from "../notifications-list";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function draw(props: Partial<ConsoleNotificationsListProps>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(ConsoleNotificationsList, { empty: "Nothing new", ...props }) })));
  return host;
}

const area = (rows: readonly [string, number][], onOpen = () => undefined): NotificationArea => ({ key: "visit", label: "Visits", rows: rows.map(([label, count]) => ({ key: label, label, count, onOpen })) });

describe("waitingAreas", () => {
  it("keeps the destinations something waits at and drops an area left with none", () => {
    expect(waitingAreas([area([["Desk", 2], ["Requests", 0]]), { key: "mine", label: "Mine", rows: [{ key: "inbox", label: "Inbox", count: 0, onOpen: () => undefined }] }]).map((one) => [one.label, one.rows.map((row) => row.label)])).toEqual([["Visits", ["Desk"]]]);
    expect(waitingAreas(undefined)).toEqual([]);
  });
});

describe("ConsoleNotificationsList", () => {
  it("says so when nothing waits and no message stands", () => {
    const drawn = draw({ waiting: [area([["Desk", 0]])], messages: [] });
    expect(drawn.textContent).toBe("Nothing new");
  });

  it("names the panel in its head beside the press that settles every message, also when nothing stands", () => {
    const drawn = draw({ title: "Notifications", messages: [] });
    expect(drawn.querySelector('[data-slot="console-notifications-head-title"]')?.textContent).toBe("Notifications");
    expect(drawn.textContent).toContain("Nothing new");
  });

  it("lists the work that waits by area with its count, capped, and leads to a destination", () => {
    const onOpen = vi.fn();
    const drawn = draw({ waiting: [area([["Desk", 3], ["Requests", 120]], onOpen)] });
    const group = drawn.querySelector('[role="group"][aria-label="Visits"]');
    const rows = [...(group?.querySelectorAll("button") ?? [])];
    expect(rows.map((row) => row.textContent)).toEqual(["Desk3", "Requests99+"]);
    act(() => rows[0].click());
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("marks a message not yet read, opens what it is about and removes it through its own control", () => {
    const onOpen = vi.fn();
    const onRemove = vi.fn();
    const drawn = draw({ messages: [{ key: "n1", title: "Visit approved", body: "Line audit", at: "Nov 27, 10:00", unread: true, onOpen, remove: { label: "Delete", onClick: onRemove } }, { key: "n2", title: "Visit rejected", onOpen: () => undefined }] });
    const messages = [...drawn.querySelectorAll('[data-slot="console-notifications-message"]')];
    expect(messages.map((one) => one.getAttribute("data-unread"))).toEqual(["true", "false"]);
    expect(messages[0].textContent).toContain("Visit approved");
    expect(messages[0].textContent).toContain("Line audit");
    expect(messages[0].textContent).toContain("Nov 27, 10:00");
    act(() => (messages[0].querySelector('button[aria-label="Delete"]') as HTMLButtonElement).click());
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    act(() => (messages[0].querySelector("button") as HTMLButtonElement).click());
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(messages[1].querySelector('button[aria-label="Delete"]')).toBeNull();
  });

  it("offers to settle every message at once only where the caller gives the press", () => {
    const onClick = vi.fn();
    const withPress = draw({ messages: [{ key: "n1", title: "Visit approved", unread: true, onOpen: () => undefined }], settleAll: { label: "Mark all read", onClick } });
    const press = [...withPress.querySelectorAll("button")].find((one) => one.textContent === "Mark all read");
    act(() => press?.click());
    expect(onClick).toHaveBeenCalledTimes(1);
    act(() => root?.unmount());
    host?.remove();
    const without = draw({ messages: [{ key: "n1", title: "Visit approved", onOpen: () => undefined }] });
    expect([...without.querySelectorAll("button")].some((one) => one.textContent === "Mark all read")).toBe(false);
  });

  const tabs = { label: "Notification lists", messages: "Received", waiting: "To do", messagesEmpty: "No messages", waitingEmpty: "Nothing to do" };

  it("puts the messages and the waiting work on a tab each, the messages first, each tab with its count", () => {
    const drawn = draw({ tabs, unread: 1, waiting: [area([["Desk", 2], ["Requests", 3]])], messages: [{ key: "n1", title: "Visit approved", unread: true, onOpen: () => undefined }] });
    const strip = [...drawn.querySelectorAll('[role="tab"]')];
    expect(strip.map((one) => [one.textContent, one.getAttribute("aria-selected")])).toEqual([["Received1", "true"], ["To do5", "false"]]);
    expect(drawn.textContent).toContain("Visit approved");
    expect(drawn.textContent).not.toContain("Desk");
    act(() => (strip[1] as HTMLButtonElement).click());
    expect(drawn.textContent).toContain("Desk");
    expect(drawn.textContent).not.toContain("Visit approved");
  });

  it("opens on the waiting work where no message stands, and says so on the messages' tab", () => {
    const drawn = draw({ tabs, waiting: [area([["Desk", 2]])], messages: [] });
    expect(drawn.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain("To do");
    act(() => (drawn.querySelector('[role="tab"]') as HTMLButtonElement).click());
    expect(drawn.textContent).toContain("No messages");
  });

  it("says that the waiting work was not read where it would say that nothing waits, and offers to read again", () => {
    const retry = vi.fn();
    const drawn = draw({ tabs, waiting: [area([["Desk", 0]])], waitingUnread: { text: "Could not load", retry: { label: "Try again", onClick: retry } }, messages: [] });
    const chosen = drawn.querySelector('[role="tab"][aria-selected="true"]');
    expect(chosen?.textContent).toBe("To do");
    expect(drawn.textContent).toContain("Could not load");
    expect(drawn.textContent).not.toContain("Nothing to do");
    act(() => ([...drawn.querySelectorAll("button")].find((one) => one.textContent === "Try again") as HTMLButtonElement).click());
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("writes no total over the part of the waiting work that was read, and draws that part", () => {
    const drawn = draw({ tabs, waiting: [area([["Desk", 2]])], waitingUnread: { text: "Loading" }, messages: [] });
    expect(drawn.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe("To do");
    expect(drawn.querySelector('[role="tabpanel"]')?.textContent).toBe("LoadingDesk2");
    expect(drawn.querySelector('[role="status"] button')).toBeNull();
  });

  it("writes no count on the tab while the waiting work is read for the first time", () => {
    const drawn = draw({ tabs: { ...tabs, waitingEmpty: "Reading" }, openOn: "waiting", waiting: null, messages: [] });
    expect(drawn.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe("To do");
    expect(drawn.querySelector('[role="tabpanel"]')?.textContent).toBe("Reading");
  });

  it("says it in the one list too", () => {
    const drawn = draw({ waiting: [], waitingUnread: { text: "Could not load" }, messages: [] });
    expect(drawn.textContent).toBe("Could not load");
  });

  const approved = { key: "n1", title: "Visit approved", unread: true, onOpen: () => undefined };

  it("says that the messages are being read where it would say that none came, on a tab that counts them", () => {
    const drawn = draw({ tabs, unread: 34, waiting: [area([["Desk", 2]])], messagesUnread: { text: "Loading" }, messages: [] });
    // They are counted, so they lead: the list opened on the other tab would hide that they are not there yet.
    expect(drawn.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe("Received34");
    expect(drawn.querySelector('[role="tabpanel"]')?.textContent).toBe("Loading");
    expect(drawn.querySelector('[role="status"] button')).toBeNull();
  });

  it("says that the messages were not read, offers to read again, and settles nothing the reader did not see", () => {
    const retry = vi.fn();
    const failed = { messagesUnread: { text: "Could not load", retry: { label: "Try again", onClick: retry } }, settleAll: { label: "Mark all read", onClick: () => undefined }, messages: [] };
    const drawn = draw({ tabs, unread: 2, ...failed });
    expect(drawn.querySelector('[role="tabpanel"]')?.textContent).toBe("Could not load" + "Try again");
    act(() => (drawn.querySelector('[role="status"] button') as HTMLButtonElement).click());
    expect(retry).toHaveBeenCalledTimes(1);
    act(() => root?.unmount());
    host?.remove();
    expect(draw(failed).textContent).toBe("Could not load" + "Try again");
  });

  it("keeps the messages that stand under the line that says they were not read again", () => {
    const drawn = draw({ tabs, unread: 1, messagesUnread: { text: "Could not load" }, messages: [approved] });
    expect(drawn.querySelector('[role="tabpanel"]')?.textContent).toBe("Could not load" + "Visit approved");
    act(() => root?.unmount());
    host?.remove();
    const inOneList = draw({ waiting: [area([["Desk", 2]])], messagesUnread: { text: "Could not load" }, messages: [approved] });
    expect(inOneList.textContent).toBe("Desk2" + "Could not load" + "Visit approved");
  });

  it("opens on the waiting work while messages nobody counted are not read", () => {
    const drawn = draw({ tabs, unread: 0, waiting: [area([["Desk", 2]])], messagesUnread: { text: "Loading" }, messages: [] });
    expect(drawn.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain("To do");
    act(() => (drawn.querySelector('[role="tab"]') as HTMLButtonElement).click());
    expect(drawn.querySelector('[role="tabpanel"]')?.textContent).toBe("Loading");
  });

  it("writes no count on the messages' tab while the count itself was not read, where it would say that none came", () => {
    const drawn = draw({ tabs, unread: null, waitingUnread: { text: "Could not count" }, messagesUnread: { text: "Could not load" }, messages: [] });
    expect([...drawn.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)).toEqual(["Received", "To do"]);
    act(() => (drawn.querySelector('[role="tab"]') as HTMLButtonElement).click());
    expect(drawn.querySelector('[role="tabpanel"]')?.textContent).toBe("Could not load");
  });

  it("opens on the tab a press named, until the reader picks one", () => {
    const drawn = draw({ tabs, openOn: "waiting", unread: 1, waiting: [area([["Desk", 2]])], messages: [approved] });
    expect(drawn.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe("To do2");
    act(() => (drawn.querySelector('[role="tab"]') as HTMLButtonElement).click());
    expect(drawn.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe("Received1");
  });

  it("puts the settling press at the end of the first day's heading, and opens them all from the foot", () => {
    const settle = vi.fn();
    const showAll = vi.fn();
    const drawn = draw({ title: "Notifications", tabs, unread: 1, settleAll: { label: "Mark all read", onClick: settle }, showAll: { label: "All received", onClick: showAll }, messages: [{ key: "n1", title: "Visit approved", group: "Today", unread: true, onOpen: () => undefined }, { key: "n2", title: "Visit rejected", group: "Yesterday", onOpen: () => undefined }] });
    const headings = [...drawn.querySelectorAll('[data-slot="console-notifications-group"]')];
    expect(headings.map((one) => one.textContent)).toEqual(["Today" + "Mark all read", "Yesterday"]);
    expect(drawn.querySelector('[data-slot="console-notifications-head"]')?.textContent).toBe("Notifications");
    act(() => (headings[0].querySelector("button") as HTMLButtonElement).click());
    expect(settle).toHaveBeenCalledTimes(1);
    act(() => ([...drawn.querySelectorAll("button")].find((one) => one.textContent === "All received") as HTMLButtonElement).click());
    expect(showAll).toHaveBeenCalledTimes(1);
  });

  it("gives the settling press a line of its own over messages with no day", () => {
    const drawn = draw({ tabs, unread: 1, settleAll: { label: "Mark all read", onClick: () => undefined }, messages: [{ key: "n1", title: "Visit approved", unread: true, onOpen: () => undefined }] });
    expect(drawn.querySelector('[data-slot="console-notifications-group"]')?.textContent).toBe("Mark all read");
  });

  it("draws a heading over each day once, and each message's kind mark in its tone, quiet where none is given", () => {
    const at = (key: string, group: string) => ({ key, title: key, group, onOpen: () => undefined });
    const drawn = draw({ messages: [{ ...at("a", "Today"), icon: createElement("svg"), tone: "danger" as const }, at("b", "Today"), at("c", "Yesterday")] });
    expect([...drawn.querySelectorAll('[data-slot="console-notifications-group"]')].map((one) => one.textContent)).toEqual(["Today", "Yesterday"]);
    expect([...drawn.querySelectorAll('[data-slot="console-notifications-kind"]')].map((one) => one.getAttribute("data-tone"))).toEqual(["danger", "neutral", "neutral"]);
  });

  it("marks an unread message by a dot on its kind mark", () => {
    const drawn = draw({ messages: [{ key: "a", title: "a", unread: true, onOpen: () => undefined }, { key: "b", title: "b", onOpen: () => undefined }] });
    expect([...drawn.querySelectorAll('[data-slot="console-notifications-kind"] [data-slot="console-notifications-unread"]')].map((one) => one.getAttribute("data-unread"))).toEqual(["true", "false"]);
  });
});
