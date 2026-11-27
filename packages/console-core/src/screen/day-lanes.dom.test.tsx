import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { DayLanes, type DayLane, type DayLanesProps } from "./day-lanes";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const lanes: DayLane[] = [
  {
    key: "p1",
    name: "Hong Gaeun",
    mark: { label: "On site", tone: "success" },
    time: "09:30-11:30",
    sub: "Line audit",
    actual: "09:24 in",
    frame: { from: 570, to: 690 },
    bars: [
      { key: "early", from: 564, to: 570, tone: "success", look: "soft" },
      { key: "stay", from: 570, to: 630, tone: "success" },
    ],
    accessibleName: "On site, Hong Gaeun, Line audit",
  },
  { key: "p2", name: "Overnight", frame: { from: -120, to: 60 }, bars: [{ key: "stay", from: -60, to: 1500, tone: "warning" }, { key: "gone", from: -300, to: -200, tone: "neutral" }], accessibleName: "Overnight" },
];

function draw(props: Partial<DayLanesProps>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(DayLanes, { label: "Today", lanes, scale: 12, heads: { name: "Visitor", time: "Planned" }, ...props }) })));
  return host;
}

const leftOf = (element: Element | null | undefined) => (element as HTMLElement | null | undefined)?.style.left;
const widthOf = (element: Element | null | undefined) => (element as HTMLElement | null | undefined)?.style.width;

describe("DayLanes", () => {
  it("places a lane's frame and bars by their share of the day", () => {
    const plot = draw({});
    const lane = plot.querySelector('[data-lane="p1"]');
    expect(leftOf(lane?.querySelector('[data-bar="stay"]'))).toBe(`${(570 / 1440) * 100}%`);
    expect(widthOf(lane?.querySelector('[data-bar="stay"]'))).toBe(`${(60 / 1440) * 100}%`);
    expect(lane?.textContent).toContain("09:30-11:30");
    expect(lane?.textContent).toContain("09:24 in");
  });

  it("cuts a bar the day cuts at both ends and leaves out one that lies outside the day", () => {
    const lane = draw({}).querySelector('[data-lane="p2"]');
    const stay = lane?.querySelector('[data-bar="stay"]');
    expect(leftOf(stay)).toBe("0%");
    expect(widthOf(stay)).toBe("100%");
    expect(stay?.children).toHaveLength(2);
    expect(lane?.querySelector('[data-bar="gone"]')).toBeNull();
  });

  it("widens the axis as the view narrows rather than shrinking the day", () => {
    const axis = (scale: 24 | 12 | 6) => {
      const plot = draw({ scale });
      const width = widthOf(plot.querySelector('[data-lane="p1"] button[aria-expanded]'));
      act(() => root?.unmount());
      host?.remove();
      return width;
    };
    expect([axis(24), axis(12), axis(6)]).toEqual(["100%", "200%", "400%"]);
  });

  it("draws the line of the present moment only where the day shown has one", () => {
    expect(draw({ now: { minute: 720, label: "12:00" } }).textContent).toContain("12:00");
    act(() => root?.unmount());
    host?.remove();
    expect(draw({}).querySelector("[data-part-console-day-lane-now]")).toBeNull();
  });

  it("opens a lane's record from its name cell and its bar from its axis", () => {
    const onOpen = vi.fn();
    const onPeek = vi.fn();
    const plot = draw({ onOpen, onPeek });
    const [name, axis] = [...(plot.querySelectorAll<HTMLButtonElement>('[data-lane="p1"] button') ?? [])];
    act(() => name?.click());
    expect(onOpen).toHaveBeenCalledWith("p1");
    act(() => axis?.click());
    expect(onPeek).toHaveBeenCalledWith("p1");
  });

  it("puts a look at a bar away when its axis is pressed again", () => {
    const onPeek = vi.fn();
    const plot = draw({ onPeek, peekKey: "p1", peek: createElement("span", null, "peek body") });
    act(() => plot.querySelector<HTMLButtonElement>('[data-lane="p1"] button[aria-expanded="true"]')?.click());
    expect(onPeek).toHaveBeenCalledWith(null);
    expect(document.body.textContent).toContain("peek body");
  });

  it("says so where there is no lane", () => {
    expect(draw({ lanes: [], empty: createElement("span", null, "Nothing planned") }).textContent).toContain("Nothing planned");
  });
});
