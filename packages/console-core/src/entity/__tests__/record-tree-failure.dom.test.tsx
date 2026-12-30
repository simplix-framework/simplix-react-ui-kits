import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordTree, type RecordTreeProps } from "../record-tree";

interface Place {
  readonly id: string;
  readonly name: string;
  readonly children?: readonly Place[];
}

let root: Root;
let host: HTMLElement;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function draw(props: Partial<RecordTreeProps<Place>>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const tree = createElement(RecordTree<Place>, { rows: [], columns: [{ key: "name", field: "name", header: "Name" }], idField: "id", childrenField: "children", empty: { title: "No places" }, ...props });
  act(() => root.render(createElement(UIProvider, { children: tree })));
  return host;
}

describe("a tree whose read failed", () => {
  it("says so in the tree's place and reads again, where an empty tree would say that there is none", () => {
    const onRetry = vi.fn();
    const drawn = draw({ failure: { onRetry } });
    expect(drawn.querySelector('[role="alert"]')).not.toBeNull();
    expect(drawn.textContent).not.toContain("No places");
    act(() => drawn.querySelector<HTMLButtonElement>('[role="alert"] button')?.click());
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("keeps the rows of an earlier answer, under the line that says as of when they stand", () => {
    const onRetry = vi.fn();
    const drawn = draw({ failure: { onRetry, at: Date.now() }, rows: [{ id: "a", name: "Main gate" }] });
    expect(drawn.querySelector('[role="alert"]')).toBeNull();
    expect(drawn.textContent).toContain("Main gate");
    expect(drawn.querySelector('[role="status"]')?.textContent).toBe("kept.readAt");
    act(() => drawn.querySelector<HTMLButtonElement>('[data-slot="alert-banner"] button')?.click());
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("draws no line over rows its last read answered", () => {
    expect(draw({ rows: [{ id: "a", name: "Main gate" }] }).querySelector('[data-slot="alert-banner"]')).toBeNull();
  });

  it("says that there is none only for a read that answered, in the place of the table", () => {
    const drawn = draw({});
    expect(drawn.textContent).toContain("No places");
    expect(drawn.querySelector("table")).toBeNull();
  });
});
