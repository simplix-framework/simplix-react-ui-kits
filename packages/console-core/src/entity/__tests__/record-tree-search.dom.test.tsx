import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, expect, it, vi } from "vitest";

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
  vi.useRealTimers();
});

const PLACES: readonly Place[] = [{ id: "a", name: "Main gate" }, { id: "b", name: "Packing line" }];

/** The names the tree draws once the words were typed into its search. */
function found(typed: string, props: Partial<RecordTreeProps<Place>>): readonly string[] {
  vi.useFakeTimers();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const tree = createElement(RecordTree<Place>, { rows: PLACES, columns: [{ key: "name", field: "name", header: "Name" }], idField: "id", childrenField: "children", ...props });
  act(() => root.render(createElement(UIProvider, { children: tree })));
  const box = host.querySelector("input")!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(box, typed);
    box.dispatchEvent(new Event("input", { bubbles: true }));
  });
  act(() => vi.advanceTimersByTime(1000));
  return PLACES.map((place) => place.name).filter((name) => host.textContent?.includes(name));
}

/** The application's rule of this test: a name is found without its spaces. */
const packed = (row: Place, word: string) => row.name.replace(/ /g, "").toLowerCase().includes(word);

it("finds a row by the application's own rule, one word at a time, where the fields are compared as they are written", () => {
  expect(found("maingate", { searchFields: ["name"] })).toEqual([]);
  act(() => root.unmount());
  host.remove();
  expect(found("maingate", { searchPredicate: packed })).toEqual(["Main gate"]);
  act(() => root.unmount());
  host.remove();
  expect(found("line packingl", { searchPredicate: packed })).toEqual(["Packing line"]);
});
