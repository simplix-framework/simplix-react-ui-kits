import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { useSiteScheme, type SiteSchemeChoice } from "../site-scheme";

const own = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw new DOMException("Access is denied for this document.", "SecurityError");
    },
  });
});

afterEach(() => {
  if (own) Object.defineProperty(globalThis, "localStorage", own);
  else Reflect.deleteProperty(globalThis, "localStorage");
  vi.unstubAllGlobals();
});

it("draws a site whose storage the browser refuses, and keeps the reader's scheme for the page", () => {
  const latest: { choice?: SiteSchemeChoice } = {};
  function Probe() {
    latest.choice = useSiteScheme();
    return null;
  }
  const root = createRoot(document.createElement("div"));
  act(() => root.render(<Probe />));
  expect(latest.choice?.scheme).toBe("system");
  act(() => latest.choice?.setScheme("dark"));
  expect(latest.choice?.scheme).toBe("dark");
  act(() => root.unmount());
});
