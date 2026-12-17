import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ConsoleNotificationsDialog, type ConsoleNotificationsDialogProps } from "../notifications-dialog";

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
    pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0, onPageChange: () => undefined },
  };
  act(() => root?.render(createElement(UIProvider, { children: createElement(ConsoleNotificationsDialog<"all" | "unread", "today" | "week", "any" | "visit">, { ...base, ...props }) })));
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

  it("lists the messages with a removing press each, and chooses a kind", () => {
    const onRemove = vi.fn();
    const onKind = vi.fn();
    const drawn = draw({
      messages: [{ key: "n1", title: "Visit approved", group: "Today", unread: true, onOpen: () => undefined, remove: { label: "Delete", onClick: onRemove } }],
      kinds: { label: "Kind", options: [{ value: "any", label: "Any" }, { value: "visit", label: "Visits" }], value: "any", onChange: onKind },
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1, onPageChange: () => undefined },
    });
    expect(drawn.querySelector('[data-slot="console-notifications-group"]')?.textContent).toBe("Today");
    act(() => (drawn.querySelector('button[aria-label="Delete"]') as HTMLButtonElement).click());
    expect(onRemove).toHaveBeenCalledTimes(1);
    act(() => ([...drawn.querySelectorAll("button")].find((one) => one.textContent === "Visits") as HTMLButtonElement).click());
    expect(onKind).toHaveBeenCalledWith("visit");
  });
});
