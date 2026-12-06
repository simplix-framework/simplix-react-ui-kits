import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { TargetBar, type TargetBarProps } from "../target-bar";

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

const rows = [{ key: "a", label: "Access log", value: 12, target: 24, unit: "mo" }];

describe("TargetBar", () => {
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
    expect(img().getAttribute("aria-label")).toBe("targetBar.down");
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
});
