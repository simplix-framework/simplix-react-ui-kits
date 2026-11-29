import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { recordValueText } from "../record-contract";
import { RecordValueView, type RecordValue } from "../record-value";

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

function draw(value: RecordValue): HTMLElement {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root?.render(createElement(UIProvider, { children: createElement(RecordValueView, { value }) }));
  });
  return host;
}

describe("several values of one field", () => {
  it("draws each on its own line as its own kind: a name that opens its record stays a link", () => {
    const open = vi.fn();
    const drawn = draw({ lines: [{ link: "Site rules (v2)", onClick: open }, "Safety briefing", { badge: { label: "Out of use", tone: "neutral" } }] });
    const link = drawn.querySelector<HTMLButtonElement>("button");
    expect(link?.textContent).toBe("Site rules (v2)");
    act(() => link?.click());
    expect(open).toHaveBeenCalledTimes(1);
    expect(drawn.textContent).toContain("Safety briefing");
    expect(drawn.textContent).toContain("Out of use");
    // One line a value, in the order given.
    const lines = [...(drawn.firstElementChild?.children ?? [])].map((line) => line.textContent);
    expect(lines).toEqual(["Site rules (v2)", "Safety briefing", "Out of use"]);
  });

  it("draws no value where there is none", () => {
    const empty = draw({ lines: [] });
    const none = draw(null);
    expect(empty.innerHTML).toBe(none.innerHTML);
  });

  it("reads as its lines' texts, joined", () => {
    expect(recordValueText({ lines: [{ link: "Site rules" }, "Safety briefing", null] })).toBe("Site rules, Safety briefing");
    expect(recordValueText({ lines: [] })).toBe("");
  });
});
