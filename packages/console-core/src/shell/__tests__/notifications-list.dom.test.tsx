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
});
