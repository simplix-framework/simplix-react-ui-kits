import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryHistory, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { dismissAllErrors, dispatchError, useErrorStore } from "@simplix-react/ui";
import { afterEach, beforeAll, expect, it, vi } from "vitest";

import { useErrorsLeaveWithRoute } from "../errors-of-route";

/**
 * An error of the screen the reader left does not stand over the one they opened. The router is a real
 * one, loaded as its provider loads it, and handed over by `useRouter`: its own components read
 * another copy of React here than the framework's do.
 */

const held: { router: unknown } = { router: undefined };
vi.mock("@tanstack/react-router", async (original) => ({ ...(await original<Record<string, unknown>>()), useRouter: () => held.router }));

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  window.scrollTo = vi.fn();
});

afterEach(() => {
  act(() => {
    dismissAllErrors();
    root?.unmount();
  });
  host?.remove();
});

function Shell() {
  useErrorsLeaveWithRoute();
  return createElement("div", null, createElement("p", { id: "errors" }, String(useErrorStore().length)));
}

/** One error of the screen; the store keeps one of each sentence. */
const fail = (message: string) => act(() => dispatchError({ category: "server", message, status: 500 } as Parameters<typeof dispatchError>[0]));
const count = () => host?.querySelector("#errors")?.textContent;

it("drops the errors of a route when another opens, and keeps them while the address changes on one route", async () => {
  const rootRoute = createRootRoute();
  const visits = createRoute({ getParentRoute: () => rootRoute, path: "/visits", component: () => null });
  // The screen being opened fails as it loads: that error is its own and stays.
  const cards = createRoute({ getParentRoute: () => rootRoute, path: "/cards", component: () => null, loader: () => dispatchError({ category: "server", message: "HTTP 503", status: 503 } as Parameters<typeof dispatchError>[0]) });
  const router = createRouter({ routeTree: rootRoute.addChildren([visits, cards]), history: createMemoryHistory({ initialEntries: ["/visits"] }) });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  held.router = router;
  router.history.subscribe(() => void router.load());
  await act(async () => router.load());
  act(() => root?.render(createElement(Shell)));
  fail("The cards were not read");
  fail("The visits were not read");
  expect(count()).toBe("2");
  await act(async () => router.navigate({ to: "/visits", search: { id: "1" } } as never));
  expect(count()).toBe("2");
  await act(async () => router.navigate({ to: "/cards" } as never));
  expect(count()).toBe("1");
});
