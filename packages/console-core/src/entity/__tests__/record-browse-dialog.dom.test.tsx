import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordBrowseDialog } from "../record-browse-dialog";
import { indexScopes, localBrowseRows, type RecordBrowse, type RecordBrowseRequest, type RecordBrowseRow } from "../record-browse";
import type { RecordTreeChoice } from "../record-tree-choice";

/**
 * The browse dialog opens on the node it is told to, lists that node's rows, names a row's other
 * nodes as 「외 N」, offers every node when the chosen one holds nothing the text matches, and hands
 * the confirmed choice back.
 */

let root: Root | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.replaceChildren();
});

const TREE: readonly RecordTreeChoice[] = [
  { value: "sales", label: "Sales", children: [{ value: "sales-1", label: "Sales 1" }] },
  { value: "plant", label: "Plant" },
];
const ROWS: readonly RecordBrowseRow[] = [
  { value: "kim", label: "Kim", detail: "Manager", scopes: ["sales-1", "plant"] },
  { value: "lee", label: "Lee", scopes: ["plant"] },
  { value: "han", label: "Han", scopes: ["plant"], disabled: "No contact" },
];

function browse(initial: string | undefined, limit?: number): RecordBrowse {
  const index = indexScopes(TREE);
  return {
    scopes: TREE,
    initialScope: () => initial,
    useRows: (request: RecordBrowseRequest) => {
      const found = localBrowseRows(ROWS, index, request);
      return { rows: found.rows, loading: false, ...(found.outside !== undefined ? { outside: found.outside } : {}) };
    },
    ...(limit !== undefined ? { limit } : {}),
  };
}

function mount(props: Partial<Parameters<typeof RecordBrowseDialog>[0]>) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() =>
    root?.render(
      createElement(UIProvider, {
        children: createElement(RecordBrowseDialog, { open: true, onOpenChange: () => undefined, browse: browse(undefined), title: "Host", value: [], onConfirm: () => undefined, ...props }),
      }),
    ),
  );
}

const dialog = () => document.querySelector('[role="dialog"]') as HTMLElement;
const listed = () => [...dialog().querySelectorAll("li strong")].map((node) => node.textContent);
const button = (text: string) => [...dialog().querySelectorAll("button")].find((node) => node.textContent === text) as HTMLButtonElement;

describe("RecordBrowseDialog", () => {
  it("opens on the node it is told to and lists the rows of that node and of the nodes under it", () => {
    mount({ browse: browse("sales") });
    expect(listed()).toEqual(["Kim"]);
    expect(dialog().querySelector('[aria-current="true"]')?.textContent).toBe("Sales");
  });

  it("names a row's nodes within the chosen node first, the rest as a count", () => {
    mount({ browse: browse("plant") });
    const scopes = dialog().querySelector("li [data-scopes]") as HTMLElement;
    expect(scopes.title).toBe("Plant, Sales 1");
  });

  it("offers every node when the chosen one holds nothing the text matches", async () => {
    vi.useFakeTimers();
    mount({ browse: browse("sales") });
    const input = dialog().querySelector("input[type=search]") as HTMLInputElement;
    act(() => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      set.call(input, "lee");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    act(() => vi.advanceTimersByTime(400));
    vi.useRealTimers();
    expect(listed()).toEqual([]);
    act(() => button("recordBrowse.showAll").click());
    expect(listed()).toEqual(["Lee"]);
  });

  it("hands back the rows checked, and keeps an unavailable row and one past the limit out", () => {
    const onConfirm = vi.fn();
    mount({ browse: browse("plant", 1), multiple: true, onConfirm });
    const boxes = [...dialog().querySelectorAll('li [role="checkbox"]')] as HTMLButtonElement[];
    expect(boxes[2]!.disabled).toBe(true);
    act(() => boxes[0]!.click());
    expect(boxes[1]!.disabled).toBe(true);
    act(() => button("recordBrowse.confirm").click());
    expect(onConfirm).toHaveBeenCalledWith(["kim"], [ROWS[0]]);
  });
});
