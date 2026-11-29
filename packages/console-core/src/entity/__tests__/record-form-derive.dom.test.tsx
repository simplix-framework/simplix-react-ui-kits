import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * A change of one field can write into others: a floor's code follows its number until the reader
 * writes a code of their own. The form applies what `derive` returns with the change itself.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

const router: RouterAdapter = {
  navigate: () => undefined,
  getSearchParams: () => new URLSearchParams(),
  setSearchParams: () => undefined,
  useCurrentPath: () => "/floors",
  useBlocker: () => undefined,
};

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const sections: RecordFormProps["sections"] = [
  {
    key: "s",
    fields: [
      { key: "level", kind: "text", label: "Level" },
      { key: "code", kind: "text", label: "Code" },
    ],
  },
];

function mount(derive: RecordFormProps["derive"], onValuesChange?: RecordFormProps["onValuesChange"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const form = createElement(RecordForm, { title: "Floor", submitLabel: "Save", sections, derive, onValuesChange });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: form }) })));
}

const inputs = () => [...(host?.querySelectorAll("input") ?? [])] as HTMLInputElement[];

/** Types into a field the way a reader does: through the value setter React watches, then an input event. */
function type(index: number, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    const input = inputs()[index];
    setter?.call(input, value);
    input?.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("a RecordForm whose fields follow one another", () => {
  it("writes what a change derives into the other field", () => {
    mount((values, changed) => (changed === "level" ? { code: String(values.level) + "F" } : undefined));
    type(0, "7");
    expect(inputs()[1]?.value).toBe("7F");
  });

  it("leaves a field alone once the screen stops deriving it", () => {
    let codeTaken = false;
    mount((values, changed) => {
      if (changed === "code") codeTaken = true;
      return changed === "level" && !codeTaken ? { code: String(values.level) + "F" } : undefined;
    });
    type(0, "7");
    type(1, "PH");
    type(0, "8");
    expect(inputs()[1]?.value).toBe("PH");
  });

  it("changes nothing else for a form that derives nothing", () => {
    mount(undefined);
    type(0, "7");
    expect(inputs()[1]?.value).toBe("");
  });
});

describe("a RecordForm the screen reads the values of", () => {
  it("tells the values it opens on, then each change with what the change derived", () => {
    const told = vi.fn();
    mount((values, changed) => (changed === "level" ? { code: String(values.level) + "F" } : undefined), told);
    expect(told).toHaveBeenCalledTimes(1);
    expect(told.mock.calls[0]?.[0]).toMatchObject({ level: "", code: "" });
    type(0, "7");
    expect(told).toHaveBeenCalledTimes(2);
    expect(told.mock.calls[1]?.[0]).toMatchObject({ level: "7", code: "7F" });
  });
});
