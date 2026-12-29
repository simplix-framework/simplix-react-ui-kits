import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { RouteLate } from "../route-error";

/** The matches the router says are drawn, by their status. */
let matches: readonly { readonly status: string }[] = [];
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  Link: ({ children }: { children: unknown }) => createElement("a", { href: "/" }, children as never),
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) => select({ matches }),
}));

let host: HTMLElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
const draw = () =>
  act(async () => {
    root = createRoot(host);
    root.render(createElement(RouteLate));
  });

it("tells a screen the router still waits for as one that could not be loaded, with the way to try again", async () => {
  matches = [{ status: "success" }, { status: "pending" }];
  await draw();
  expect(host.textContent).toContain("error.screenLoadTitle");
  expect(host.textContent).toContain("error.tryAgain");
});

it("says nothing while a part of an open screen waits for its own code", async () => {
  matches = [{ status: "success" }, { status: "success" }];
  await draw();
  expect(host.textContent).toBe("");
});
