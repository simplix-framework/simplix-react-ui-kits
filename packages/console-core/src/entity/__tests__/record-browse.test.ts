import { describe, expect, it } from "vitest";

import { indexScopes, localBrowseRows, orderedScopeNames, scopePath, toggledValues, withinScope, type RecordBrowseRow } from "../record-browse";
import type { RecordTreeChoice } from "../record-tree-choice";

/**
 * A browse dialog lists the rows of the node chosen on its tree and of the nodes under it, names a
 * row's nodes with those under the chosen one first, and says how many rows the typed text matches
 * elsewhere when the chosen node holds none.
 */

const TREE: readonly RecordTreeChoice[] = [
  { value: "sales", label: "Sales", children: [{ value: "sales-1", label: "Sales 1" }, { value: "sales-2", label: "Sales 2" }] },
  { value: "plant", label: "Plant", children: [{ value: "quality", label: "Quality" }] },
];
const INDEX = indexScopes(TREE);

const ROWS: readonly RecordBrowseRow[] = [
  { value: "kim", label: "Kim Minjun", detail: "Manager", scopes: ["sales-1"] },
  { value: "lee", label: "Lee Seoyeon", detail: "Clerk", scopes: ["quality", "sales-2"] },
  { value: "park", label: "Park Jiho", scopes: ["plant"] },
];

describe("withinScope", () => {
  it("holds a node within itself and within every node above it, and every node within no scope", () => {
    expect(withinScope(INDEX, "sales-1", "sales-1")).toBe(true);
    expect(withinScope(INDEX, "sales-1", "sales")).toBe(true);
    expect(withinScope(INDEX, "sales-1", "plant")).toBe(false);
    expect(withinScope(INDEX, "sales-1", undefined)).toBe(true);
    expect(withinScope(INDEX, "gone", "sales")).toBe(false);
  });
});

describe("orderedScopeNames", () => {
  it("names the row's nodes within the chosen scope first, in the row's own order otherwise", () => {
    expect(orderedScopeNames(INDEX, ["quality", "sales-2"], undefined)).toEqual(["Quality", "Sales 2"]);
    expect(orderedScopeNames(INDEX, ["quality", "sales-2"], "sales")).toEqual(["Sales 2", "Quality"]);
  });

  it("leaves out a node the tree does not hold", () => {
    expect(orderedScopeNames(INDEX, ["gone", "plant"], undefined)).toEqual(["Plant"]);
  });
});

describe("localBrowseRows", () => {
  it("lists the rows of the scope and of the scopes under it", () => {
    expect(localBrowseRows(ROWS, INDEX, { scope: "sales", query: "" }).rows.map((row) => row.value)).toEqual(["kim", "lee"]);
    expect(localBrowseRows(ROWS, INDEX, { scope: "plant", query: "" }).rows.map((row) => row.value)).toEqual(["lee", "park"]);
    expect(localBrowseRows(ROWS, INDEX, { scope: undefined, query: "" }).rows).toHaveLength(3);
  });

  it("matches the typed text in the label or the detail, case ignored", () => {
    expect(localBrowseRows(ROWS, INDEX, { scope: undefined, query: "minjun" }).rows.map((row) => row.value)).toEqual(["kim"]);
    expect(localBrowseRows(ROWS, INDEX, { scope: undefined, query: "clerk" }).rows.map((row) => row.value)).toEqual(["lee"]);
  });

  it("counts the matches in every scope only while the chosen scope holds none", () => {
    expect(localBrowseRows(ROWS, INDEX, { scope: "plant", query: "kim" })).toEqual({ rows: [], outside: 1 });
    expect(localBrowseRows(ROWS, INDEX, { scope: "sales", query: "kim" }).outside).toBeUndefined();
    expect(localBrowseRows(ROWS, INDEX, { scope: "plant", query: "" }).outside).toBeUndefined();
  });
});

describe("scopePath", () => {
  it("opens the nodes above a chosen node, root first", () => {
    expect(scopePath(INDEX, "sales-1")).toEqual(["sales"]);
    expect(scopePath(INDEX, "sales")).toEqual([]);
    expect(scopePath(INDEX, undefined)).toEqual([]);
    expect(scopePath(INDEX, "gone")).toEqual([]);
  });
});

describe("toggledValues", () => {
  it("adds a value at the end and takes a chosen one out", () => {
    expect(toggledValues(["a"], "b", undefined)).toEqual(["a", "b"]);
    expect(toggledValues(["a", "b"], "a", undefined)).toEqual(["b"]);
  });

  it("adds nothing past the limit, and still takes a value out", () => {
    expect(toggledValues(["a", "b"], "c", 2)).toEqual(["a", "b"]);
    expect(toggledValues(["a", "b"], "b", 2)).toEqual(["a"]);
  });
});
