import { act, createElement, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { PageHeaderProvider, UIProvider, usePageHeader } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordDetail } from "../../entity/record-detail";
import { RecordForm } from "../../entity/record-form";
import { ActionDialog } from "../../page/action-dialog";
import { ConsoleTopBar } from "../console-top-bar";
import { ConsoleContentColumn } from "../content-column";

/** Where the focus goes in a console once a command took the control away that held it, and once the bell's list is closed. */

vi.mock("../self-access-notice", () => ({ SelfAccessNotice: () => null }));

let root: Root | undefined;
let host: HTMLElement | undefined;
beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("CSS", { escape: (text: string) => text });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  Element.prototype.scrollIntoView = vi.fn();
});
beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  document.body.innerHTML = "";
});

const draw = (page: ReactNode) => act(() => root?.render(createElement(UIProvider, { children: createElement(PageHeaderProvider, { children: page }) })));
const later = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 20))));
const answered = async (change: () => void) => {
  act(change);
  await later();
};
const button = (name: string) => [...document.querySelectorAll("button")].find((one) => (one.getAttribute("aria-label") ?? one.textContent) === name) as HTMLButtonElement;
const held = () => (document.activeElement === document.body ? "the page" : document.activeElement?.textContent);
const key = async (name: string) => {
  act(() => void document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true })));
  await later();
};
async function press(name: string): Promise<void> {
  act(() => button(name).focus());
  await key("Enter");
  act(() => button(name).click());
  await later();
}

/** The title of a page, which the column draws over it. */
function Titled({ children }: { readonly children: ReactNode }) {
  usePageHeader({ title: "Visits" });
  return children;
}
const inColumn = (page: ReactNode) => createElement(ConsoleContentColumn, { children: createElement(Titled, { children: page }) });

describe("a verb that asks in a dialog and is gone afterwards", () => {
  let settle: (canceled: boolean) => void;
  function Visit() {
    const [canceled, setCanceled] = useState(false);
    const [asking, ask] = useState(false);
    settle = (next) => {
      setCanceled(next);
      ask(false);
    };
    return (
      <>
        <RecordDetail title="Visit of Hong" sections={[]} actions={canceled ? [] : [{ label: "Cancel the visit", onClick: () => ask(true) }]} />
        <ActionDialog title="Cancel the visit?" open={asking} onOpenChange={ask} submit={{ label: "Cancel it", onSubmit: () => new Promise(() => undefined) }} />
      </>
    );
  }

  it("hands the focus to a heading of the screen, and to nothing the reader has left", async () => {
    draw(inColumn(<Visit />));
    await press("Cancel the visit");
    expect(document.querySelector('[role="dialog"]')?.contains(document.activeElement)).toBe(true);
    await press("Cancel it");
    await answered(() => settle(true));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement?.matches("h1, h2")).toBe(true);
  });
});

describe("a settings page that stays", () => {
  let stored: () => void;
  function Settings({ submitWhen }: { readonly submitWhen: "always" | "changed" }) {
    const [round, setRound] = useState(0);
    return (
      <RecordForm
        key={round}
        title="Policy"
        submitLabel="Save"
        submitWhen={submitWhen}
        footer="sticky"
        sections={[{ key: "one", title: "One", fields: [{ key: "days", label: "Days", kind: "text", value: String(round) }] }]}
        onSubmit={() => new Promise<void>((done) => {
          stored = () => {
            setRound((at) => at + 1);
            done();
          };
        })}
      />
    );
  }

  it.each(["always", "changed"] as const)("keeps the focus on its save button once it is drawn anew (%s)", async (submitWhen) => {
    draw(inColumn(<Settings submitWhen={submitWhen} />));
    const field = document.querySelector<HTMLInputElement>('[data-record-field="days"] input')!;
    act(() => {
      field.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "7");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const before = button("Save");
    await press("Save");
    expect(document.activeElement).toBe(before);
    await answered(() => stored());
    expect(before.isConnected).toBe(false);
    expect(held()).toBe("Save");
    expect(button("Save").disabled).toBe(false);
    expect(button("Save").getAttribute("aria-disabled")).toBe(submitWhen === "changed" ? "true" : null);
  });
});

describe("the bell", () => {
  function Bar() {
    const [open, setOpen] = useState(false);
    return (
      <ConsoleTopBar
        title="Console"
        areas={[]}
        area=""
        onArea={() => undefined}
        region={{ label: "Region", empty: "None", items: [], onSelect: () => undefined }}
        notifications={{ label: "Notifications", empty: "Nothing", open, onOpenChange: setOpen }}
        onHelp={() => undefined}
        account={{ name: "Admin", menu: null }}
      />
    );
  }

  it("says that its list is open, and takes the focus back on Escape", async () => {
    draw(<Bar />);
    expect(button("Notifications").getAttribute("aria-expanded")).toBe("false");
    await press("Notifications");
    expect(button("Notifications").getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).not.toBe(button("Notifications"));
    await key("Escape");
    expect(button("Notifications").getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button("Notifications"));
  });
});
