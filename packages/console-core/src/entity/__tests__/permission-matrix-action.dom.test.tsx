import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { PermissionMatrix, type PermissionMatrixProps } from "../permission-matrix";

/**
 * A row of the matrix can carry a verb of its own, the way back from a row the holder decides
 * itself to one it leaves to something else.
 */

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

function draw(rows: PermissionMatrixProps["rows"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(PermissionMatrix, { corner: "Area", columns: ["View"], rows }) })));
  return host;
}

describe("a matrix row with a verb of its own", () => {
  it("draws the verb after the row's cells and runs it when pressed", () => {
    const reset = vi.fn();
    const drawn = draw([
      { key: "VISIT", label: "Visit", cells: [{ state: "on" }], action: { label: "Follow the roles", onClick: reset } },
      { key: "AUDIT", label: "Audit", cells: [{ state: "off" }] },
    ]);
    const buttons = [...drawn.querySelectorAll("button")].filter((button) => button.textContent === "Follow the roles");
    expect(buttons).toHaveLength(1);
    act(() => buttons[0]?.click());
    expect(reset).toHaveBeenCalledTimes(1);
    // Every row has the trailing cell, so the columns stay aligned under the head.
    expect([...drawn.querySelectorAll("tbody tr")].map((row) => row.querySelectorAll("td").length)).toEqual([3, 3]);
  });

  it("draws no trailing column where no row has a verb", () => {
    const drawn = draw([{ key: "AUDIT", label: "Audit", cells: [{ state: "off" }] }]);
    expect(drawn.querySelectorAll("thead th")).toHaveLength(2);
    expect(drawn.querySelectorAll("tbody tr td")).toHaveLength(2);
  });
});
