import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";

import { ConsoleCommandPalette, type ConsoleCommand } from "../command-palette";

/**
 * ⌘ or Ctrl with Enter opens the selected row in a new tab. A new tab is opened by the browser, not
 * by the router, so the address is the route under the path the app is mounted at.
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

const COMMANDS: readonly ConsoleCommand[] = [{ key: "users", group: "go", label: "Users", href: "/users", run: () => undefined }];

function adapter(mounted: boolean): RouterAdapter {
  return {
    navigate: () => undefined,
    getSearchParams: () => new URLSearchParams(),
    setSearchParams: () => undefined,
    useCurrentPath: () => "/",
    ...(mounted ? { buildHref: (to: string) => `/console${to}` } : {}),
  };
}

function openInNewTab(router: RouterAdapter | null) {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() =>
    root?.render(
      createElement(UIProvider, {
        children: createElement(RouterContext.Provider, {
          value: router,
          children: createElement(ConsoleCommandPalette, { open: true, onOpenChange: () => undefined, commands: COMMANDS }),
        }),
      }),
    ),
  );
  const field = document.querySelector("input");
  act(() => {
    field?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true, cancelable: true }));
  });
  return open;
}

describe("ConsoleCommandPalette new tab", () => {
  it("opens the selected destination under the path the app is mounted at", () => {
    expect(openInNewTab(adapter(true))).toHaveBeenCalledWith("/console/users", "_blank", "noopener");
  });

  it("opens the route as written where no adapter says where the app is mounted", () => {
    expect(openInNewTab(adapter(false))).toHaveBeenCalledWith("/users", "_blank", "noopener");
  });

  it("opens the route as written without a router", () => {
    expect(openInNewTab(null)).toHaveBeenCalledWith("/users", "_blank", "noopener");
  });
});
