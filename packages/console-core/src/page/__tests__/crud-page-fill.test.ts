import { describe, expect, it } from "vitest";

import { listFillClasses } from "../crud-page-fill";

describe("listFillClasses", () => {
  it("hands a filled page's list the rest of the window where a record floats over it", () => {
    expect(listFillClasses("fill", "dialog")).toEqual({ root: "flex min-h-0 flex-col", list: "min-h-0 flex-1" });
    expect(listFillClasses("fill", "drawer")).toEqual({ root: "flex min-h-0 flex-col", list: "min-h-0 flex-1" });
  });

  it("leaves a flowing page's list to the page's scroll", () => {
    expect(listFillClasses(undefined, "dialog")).toEqual({});
    expect(listFillClasses("flow", "drawer")).toEqual({});
  });

  it("leaves the list beside a panel, and a record drawn as a page, as they are", () => {
    expect(listFillClasses("fill", "panel")).toEqual({});
    expect(listFillClasses("fill", "page")).toEqual({});
  });
});
