import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Each test loads the module afresh, and the kit with it, which a busy machine takes seconds over.
vi.setConfig({ testTimeout: 30_000 });

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const own = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

const denied = () => new DOMException("Access is denied for this document.", "SecurityError");

/** What a browser does with the storage it is told to refuse: the name itself throws, or a write does. */
const REFUSALS: Readonly<Record<string, () => PropertyDescriptor>> = {
  "reading the name throws": () => ({
    configurable: true,
    get() {
      throw denied();
    },
  }),
  "a write throws": () => ({
    configurable: true,
    value: {
      length: 0,
      key: () => null,
      getItem: () => null,
      setItem: () => {
        throw denied();
      },
      removeItem: () => undefined,
    },
  }),
};

let root: Root | undefined;

/** Draws a hook and answers its latest result. */
function drawn<T>(hook: () => T): { readonly now: () => T } {
  let latest: T;
  function Probe(): ReactNode {
    latest = hook();
    return null;
  }
  root = createRoot(document.createElement("div"));
  act(() => root?.render(<Probe />));
  return { now: () => latest };
}

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  if (own) Object.defineProperty(globalThis, "localStorage", own);
  else Reflect.deleteProperty(globalThis, "localStorage");
});

describe.each(Object.entries(REFUSALS))("the console's own choices where the browser refuses its storage: %s", (_name, refusal) => {
  beforeEach(() => {
    vi.resetModules();
    Object.defineProperty(globalThis, "localStorage", refusal());
    window.matchMedia ??= ((query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as never;
  });

  it("loads the display preferences, which are read while the module is imported, and keeps a choice for the page", async () => {
    const { useDisplayPreferences } = await import("../display-preferences");
    const hook = drawn(useDisplayPreferences);
    act(() => hook.now().update({ density: "compact" }));
    expect(hook.now().prefs.density).toBe("compact");
  });

  it("loads the theme, which is read while the module is imported, and keeps a choice for the page", async () => {
    const { useTheme } = await import("../use-theme");
    const hook = drawn(useTheme);
    expect(hook.now().isDark).toBe(false);
    act(() => hook.now().toggleDarkMode());
    expect(hook.now().isDark).toBe(true);
  });

  it("folds the menu column", async () => {
    const { useSidebarCollapse } = await import("../sidebar-collapse");
    const hook = drawn(() => useSidebarCollapse("console"));
    act(() => hook.now().toggle());
    expect(hook.now().collapsed).toBe(true);
  });

  it("offers what the reader opened in this page", async () => {
    const { useConsoleRecents } = await import("../palette-recents");
    const hook = drawn(() => useConsoleRecents("console.recents"));
    expect(hook.now().recents).toEqual([]);
    act(() => hook.now().add({ key: "a", kind: "page", label: "A", href: "/a" }));
    expect(hook.now().recents.map((one) => one.key)).toEqual(["a"]);
  });

  it("moves a figure of the row", async () => {
    const { useTileOrder } = await import("../../layout/tile-order");
    const keys = ["a", "b"];
    const hook = drawn(() => useTileOrder("visits", keys));
    act(() => hook.now().step("b", -1));
    expect(hook.now().order).toEqual(["b", "a"]);
  });

  it("opens the manual at its own width, and takes a drag", async () => {
    const { DEFAULT_MANUAL_WIDTH, readManualWidth, writeManualWidth } = await import("../../manual/manual-width");
    expect(readManualWidth("console")).toBe(DEFAULT_MANUAL_WIDTH);
    expect(() => writeManualWidth("console", 600)).not.toThrow();
  });

  it("answers that a presentation was not kept", async () => {
    const { readRememberedPresentation, writeRememberedPresentation } = await import("../../page/presentation-memory");
    const { browserStorage } = await import("../../page/browser-storage");
    expect(readRememberedPresentation(browserStorage())).toBeUndefined();
    expect(writeRememberedPresentation(browserStorage(), "page")).toBe(false);
  });
});
