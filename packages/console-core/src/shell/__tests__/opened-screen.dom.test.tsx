import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { PageHeaderProvider, UIProvider, usePageHeader } from "@simplix-react/ui";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ConsoleContentColumn } from "../content-column";

/**
 * A screen opened from the menu takes the focus on the heading the column draws for it, and the first screen takes none.
 * The router is stood in for: the one of the kit would bring a React of its own. A console tests its own over the column.
 */

const state = vi.hoisted(() => ({ path: "/visits" }));
vi.mock("@tanstack/react-router", () => {
  const history = { get location() { return { pathname: state.path, state: {} }; }, subscribe: () => () => undefined };
  return { useRouter: () => ({ history }), useRouterState: ({ select }: { select: (now: object) => unknown }) => select({ matches: [{ pathname: state.path }] }) };
});
vi.mock("../self-access-notice", () => ({ SelfAccessNotice: () => null }));

let root: Root;
let host: HTMLElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("scrollTo", () => undefined);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

function Screen({ title }: { readonly title: string }) {
  usePageHeader({ title });
  return <button type="button">First of {title}</button>;
}
const TITLES: Readonly<Record<string, string>> = { "/visits": "Visits", "/people": "People of the site" };
function Shell() {
  const [path, setPath] = useState(state.path);
  state.path = path;
  return (
    <PageHeaderProvider>
      <nav>
        <button type="button" onClick={() => setPath("/people")}>People</button>
      </nav>
      <ConsoleContentColumn>
        <Screen key={path} title={TITLES[path]!} />
      </ConsoleContentColumn>
    </PageHeaderProvider>
  );
}
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 40))));

it("hands the focus to the screen that was opened from the menu", async () => {
  await act(async () => root.render(<UIProvider><Shell /></UIProvider>));
  await settle();
  expect(document.activeElement).toBe(document.body);
  const entry = host.querySelector<HTMLElement>("nav button")!;
  act(() => entry.focus());
  await act(async () => entry.click());
  await settle();
  expect(document.activeElement?.tagName).toBe("H1");
  expect(document.activeElement?.textContent).toBe("People of the site");
});
