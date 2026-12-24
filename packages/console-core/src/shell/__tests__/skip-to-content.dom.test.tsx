import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CONSOLE_CONTENT_ID, SkipToContent } from "../skip-to-content";

vi.mock("@simplix-react/i18n/react", async (original) => ({ ...(await original<object>()), useTranslation: () => ({ t: (key: string) => key, locale: "en", exists: () => false }) }));

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() => root.render(createElement(UIProvider, null, createElement(SkipToContent), createElement("main", { id: CONSOLE_CONTENT_ID }), createElement("button", { type: "button", id: "after" }))));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("SkipToContent", () => {
  it("puts the focus at the head of the screen, and leaves the region out of the way of a press afterwards", () => {
    const main = document.getElementById(CONSOLE_CONTENT_ID)!;
    expect(main.hasAttribute("tabindex")).toBe(false);
    act(() => host.querySelector("button")!.click());
    expect(document.activeElement).toBe(main);
    act(() => document.getElementById("after")!.focus());
    expect(main.hasAttribute("tabindex")).toBe(false);
  });
});
