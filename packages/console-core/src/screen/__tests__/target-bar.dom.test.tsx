import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { TargetBar, type TargetBarProps } from "../target-bar";
import { targetBarsStyle, targetFiguresStyle, targetLabelStyle, targetLegendStyle, targetRowStyle } from "../target-bar.style";

let root: Root | undefined;
let host: HTMLElement;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
});

function render(props: TargetBarProps) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(TargetBar, props) })));
}

const img = () => host.querySelector('[role="img"]') as HTMLElement;
const fill = () => host.querySelector('[data-slot="console-target-fill"]') as HTMLElement;
const row = () => host.querySelector('[data-slot="console-target-row"]') as HTMLElement;
const figures = () => host.querySelector('[data-slot="console-target-figures"]') as HTMLElement;
const legend = () => host.querySelector('[data-slot="console-target-legend"]') as HTMLElement;
const bars = () => host.querySelector('[data-slot="console-target-bars"]') as HTMLElement;

const rows = [{ key: "a", label: "Access log", value: 12, target: 24, unit: "mo" }];

describe("TargetBar", () => {
  it("wraps a name longer than its column in both layouts, and cuts none", () => {
    expect(targetLabelStyle.base).not.toMatch(/truncate|line-clamp/);
    expect(targetLabelStyle.base).toContain("break-words");
  });

  it("default: draws today's figures, image name and fill", () => {
    render({ rows });
    expect(host.textContent).toContain("12mo / 24mo");
    expect(img().getAttribute("aria-label")).toBe("Access log 12mo / 24mo");
    expect(fill().getAttribute("data-reached")).toBe("false");
    expect(fill().hasAttribute("data-tone")).toBe(false);
    expect(host.querySelector('[data-slot="console-target-row"], [data-slot="console-target-legend"]')).toBeNull();
  });

  it("comparison: fills in the primary look below the rule", () => {
    render({ rows, reading: "comparison" });
    expect(fill().getAttribute("data-reached")).toBe("true");
  });

  it("sets the tone on the row and the fill", () => {
    render({ rows: [{ ...rows[0], tone: "error" }], reading: "comparison" });
    expect(row().getAttribute("data-tone")).toBe("error");
    expect(fill().getAttribute("data-tone")).toBe("error");
  });

  it("draws from, to and delta and names both values and the move", () => {
    render({
      reading: "comparison",
      rows: [{ ...rows[0], tone: "changed", valueText: { from: "24 mo", to: "12 mo", delta: "12", direction: "down" } }],
    });
    expect(figures().querySelector("del")?.textContent).toBe("24 mo");
    expect(figures().querySelector("b")?.textContent).toBe("12 mo");
    expect(figures().querySelector('[data-slot="console-target-delta"]')?.textContent).toContain("12");
    expect(figures().querySelector('[data-slot="console-target-delta"]')?.textContent).toBe("▼ 12");
    expect(img().getAttribute("aria-label")).toBe("targetBar.down");
  });

  it("marks a direction that has no figure and names it", () => {
    render({
      reading: "comparison",
      rows: [{ ...rows[0], tone: "changed", valueText: { from: "12 mo", to: "360 d", direction: "down" } }],
    });
    const delta = figures().querySelector('[data-slot="console-target-delta"]');
    expect(delta?.textContent).toBe("▼");
    expect(delta?.querySelector("[aria-hidden]")?.textContent).toBe("▼");
    expect(img().getAttribute("aria-label")).toBe("targetBar.downOnly");
  });

  it("marks an upward direction that has no figure and names it", () => {
    render({
      reading: "comparison",
      rows: [{ ...rows[0], tone: "changed", valueText: { from: "30 d", to: "2 mo", direction: "up" } }],
    });
    expect(figures().querySelector('[data-slot="console-target-delta"]')?.textContent).toBe("▲");
    expect(img().getAttribute("aria-label")).toBe("targetBar.upOnly");
  });

  it("draws no mark and names no move without a direction", () => {
    render({
      reading: "comparison",
      rows: [{ ...rows[0], tone: "changed", valueText: { from: "12 mo", to: "366 d" } }],
    });
    expect(figures().querySelector('[data-slot="console-target-delta"]')).toBeNull();
    expect(figures().textContent).not.toMatch(/[▲▼]/);
    expect(img().getAttribute("aria-label")).toBe("targetBar.comparison");
  });

  it("lays label, track and figures on one line", () => {
    render({ rows, layout: "inline" });
    expect(row().getAttribute("data-layout")).toBe("inline");
  });

  it("draws the legend once above the rows, swatches hidden", () => {
    render({ rows, reading: "comparison", legend: { value: "Entered", target: "In force", changed: "Changed" } });
    expect([...legend().querySelectorAll("li")].map((li) => li.textContent)).toEqual(["Entered", "In force", "Changed"]);
    expect(legend().querySelectorAll('[aria-hidden="true"]')).toHaveLength(3);
  });

  it("draws empty tracks at a zero ceiling and still names both values", () => {
    render({ reading: "comparison", rows: [{ key: "z", label: "Zero", value: 0, target: 0, valueText: "0 d" }] });
    expect(fill().style.width).toBe("0%");
    expect(img().getAttribute("aria-label")).toBe("targetBar.comparison");
  });
  it("lays the rows of an inline set on the set's own columns, so every track has one left edge and one width", () => {
    render({
      layout: "inline",
      reading: "comparison",
      legend: { value: "Entered", target: "In force" },
      rows: [
        { ...rows[0], tone: "changed", valueText: { from: "36 mo", to: "48 mo", delta: "12 mo", direction: "up" } },
        { key: "b", label: "Sign-in log", value: 36, target: 36, unit: "mo" },
      ],
    });
    expect(bars().getAttribute("data-layout")).toBe("inline");
    // The rows are the set's direct children, so they can take its columns.
    const children = [...bars().children].map((child) => child.getAttribute("data-slot"));
    expect(children).toEqual(["console-target-legend", "console-target-row", "console-target-row"]);
    // The set owns the three columns; the figures column is as wide as the widest row's figures.
    expect(targetBarsStyle.variants.layout.inline).toContain("grid");
    expect(targetBarsStyle.variants.layout.inline).toContain("grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto]");
    expect(targetBarsStyle.variants.layout.stacked).toContain("flex-col");
    // A row spans the set and takes its columns rather than sizing its own.
    expect(targetRowStyle.variants.layout.inline).toContain("col-span-full");
    expect(targetRowStyle.variants.layout.inline).toContain("grid-cols-subgrid");
    expect(targetRowStyle.variants.layout.inline).not.toContain("grid-cols-[");
    // The legend spans the set's columns.
    expect(targetLegendStyle.base).toContain("col-span-full");
    // A shorter row's figures end at the column's end, as they did when the column was its own.
    expect(targetFiguresStyle.base).toContain("text-end");
  });

  it("draws a legend-only inline set with no rows", () => {
    render({ rows: [], layout: "inline", reading: "comparison", legend: { value: "Entered", target: "In force" } });
    expect(bars().getAttribute("data-layout")).toBe("inline");
    expect(legend().querySelectorAll("li")).toHaveLength(2);
    expect(host.querySelector('[data-slot="console-target-row"]')).toBeNull();
  });
});
