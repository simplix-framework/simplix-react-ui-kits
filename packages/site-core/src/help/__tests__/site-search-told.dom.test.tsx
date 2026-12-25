import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { SiteSearch, type SiteSearchMatch } from "../search-hero";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true));
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  vi.useRealTimers();
});

function draw(value: string, matches: readonly SiteSearchMatch[]) {
  if (!root || !host?.isConnected) {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  }
  act(() =>
    root?.render(
      <SiteSearch label="Search help" value={value} onValueChange={() => {}} matches={matches} onPick={() => {}} foundLabel={`${matches.length} results`} emptyLabel="Nothing matches" listId="results" />,
    ),
  );
}
const told = () => host?.querySelector('[role="status"]')?.textContent;
const pause = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

it("tells what matched once the typing stops, and not at every key", () => {
  draw("", []);
  pause(700);
  expect(told()).toBe("");
  draw("r", [{ key: "a", title: "Refunds" }, { key: "b", title: "Reports" }]);
  pause(600);
  draw("ref", [{ key: "a", title: "Refunds" }]);
  pause(600);
  expect(told()).toBe("");
  pause(100);
  expect(told()).toBe("1 results");
  draw("refx", []);
  expect(told()).toBe("");
  pause(700);
  expect(told()).toBe("Nothing matches");
});
