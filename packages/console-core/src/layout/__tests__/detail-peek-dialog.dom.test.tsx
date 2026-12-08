import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { DetailPeekDialog } from "../detail-peek-dialog";
import { PeekHostContext, type PeekHostController } from "../../peek/peek-context";

/**
 * A peek is a record opened in a dialog, so it takes the width of a record opened in one: the theme's
 * `--detail-dialog-width`. A theme that names none leaves the dialog at its own class width.
 */

let root: Root | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.documentElement.style.removeProperty("--detail-dialog-width");
  document.body.replaceChildren();
});

function mount(): HTMLElement | null {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() =>
    root?.render(
      createElement(UIProvider, {
        children: createElement(DetailPeekDialog, { open: true, onOpenChange: () => undefined, title: "Record", closeLabel: "Close", children: "body" }),
      }),
    ),
  );
  return document.querySelector('[role="dialog"]');
}

describe("DetailPeekDialog width", () => {
  it("caps the dialog at the theme's dialog width, and never past the window", () => {
    document.documentElement.style.setProperty("--detail-dialog-width", "1120px");
    const dialog = mount();
    expect(dialog?.style.maxWidth).toBe("min(1120px, calc(100% - 2rem))");
  });

  it("keeps the class width where the theme names none", () => {
    const dialog = mount();
    expect(dialog).not.toBeNull();
    expect(dialog?.style.maxWidth).toBe("");
    expect(dialog?.className).toContain("sm:max-w-3xl");
  });
});

/**
 * 「Go to page」 moves through the app's router, which adds the path the app is mounted at, where an
 * assigned address left that path out. The destination is drawn under the dialogs, so every peek closes.
 */
describe("DetailPeekDialog go-to action", () => {
  it("navigates to the page through the router adapter and closes every peek", () => {
    const navigate = vi.fn<RouterAdapter["navigate"]>();
    const router: RouterAdapter = { navigate, getSearchParams: () => new URLSearchParams(), setSearchParams: () => undefined, useCurrentPath: () => "/" };
    const peeks: PeekHostController = { open: vi.fn(), close: vi.fn(), closeAll: vi.fn(), depth: 2 };
    const onOpenChange = vi.fn();
    const host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() =>
      root?.render(
        createElement(UIProvider, {
          children: createElement(RouterContext.Provider, {
            value: router,
            children: createElement(PeekHostContext.Provider, {
              value: peeks,
              children: createElement(DetailPeekDialog, { open: true, onOpenChange, title: "Record", closeLabel: "Close", goToHref: "/orders?id=7", goToLabel: "Go to page", children: "body" }),
            }),
          }),
        }),
      ),
    );
    const goTo = [...document.querySelectorAll("button")].find((button) => button.textContent?.includes("Go to page"));
    act(() => goTo?.click());

    expect(navigate).toHaveBeenCalledWith("/orders?id=7");
    expect(peeks.closeAll).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
