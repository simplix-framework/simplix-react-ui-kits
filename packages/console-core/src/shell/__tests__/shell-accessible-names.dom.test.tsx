import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TooltipProvider, UIProvider } from "@simplix-react/ui";

import { ConsoleCommandPalette } from "../command-palette";
import { ConsoleTopBar } from "../console-top-bar";

/**
 * The shell's controls keep a name for a screen reader at every width: the account button when
 * its name folds away beside the avatar, and the command palette's dialog, which describes itself.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => undefined;
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

function mount(node: ReturnType<typeof createElement>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, null, createElement(TooltipProvider, null, node))));
}

describe("the account button", () => {
  it("carries a name of its own, so it is named where the account's name is hidden", () => {
    mount(
      createElement(ConsoleTopBar, {
        title: "Console",
        areas: [],
        area: "",
        onArea: () => undefined,
        region: { label: "Region", empty: "None", items: [], onSelect: () => undefined },
        notifications: { label: "Notifications", empty: "Nothing", onOpenChange: () => undefined },
        onHelp: () => undefined,
        account: { name: "Admin", menu: null },
      }),
    );
    const account = host?.querySelector('[data-part="console-preview-account"]');
    expect(account?.getAttribute("aria-label")).toBeTruthy();
  });
});

describe("the command palette", () => {
  it("describes its dialog, so the dialog has a description and no warning is raised", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    mount(createElement(ConsoleCommandPalette, { open: true, onOpenChange: () => undefined, commands: [] }));
    const dialog = document.querySelector('[role="dialog"]');
    const describedBy = dialog?.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy ?? "")?.textContent).toBeTruthy();
    const said = [...error.mock.calls, ...warn.mock.calls].map((call) => String(call[0]));
    expect(said.filter((line) => line.includes("Description"))).toEqual([]);
  });
});
