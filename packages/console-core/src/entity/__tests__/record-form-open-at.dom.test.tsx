import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom runs no frames and lays nothing out: the frame runs at once and the scroll is recorded.
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    run(0);
    return 0;
  });
  Element.prototype.scrollIntoView = vi.fn();
  // jsdom has no CSS.escape; the keys of this test need none.
  vi.stubGlobal("CSS", { escape: (value: string) => value });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.mocked(Element.prototype.scrollIntoView).mockClear();
});

const sections = (withPlace: boolean): RecordFormProps["sections"] => [
  { key: "basic", title: "Basic", fields: [{ key: "name", kind: "text", label: "Name", value: "Lab" }] },
  { key: "places", title: "Places", fields: withPlace ? [{ key: "place", kind: "text", label: "Place", value: "" }] : [] },
];

async function draw(props: Partial<RecordFormProps> & { readonly sections: RecordFormProps["sections"] }) {
  if (!host) {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  }
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Type", submitLabel: "Save", ...props }) }));
    await Promise.resolve();
  });
  return host;
}

const focusedField = () => document.activeElement?.closest("[data-record-field]")?.getAttribute("data-record-field") ?? null;

describe("a RecordForm opened at a field", () => {
  it("moves the focus to the field and scrolls it into view", async () => {
    await draw({ sections: sections(true), openAt: "place" });
    expect(focusedField()).toBe("place");
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("waits for a field that is drawn later, and moves once", async () => {
    await draw({ sections: sections(false), openAt: "place" });
    expect(focusedField()).toBeNull();
    await draw({ sections: sections(true), openAt: "place" });
    expect(focusedField()).toBe("place");
    // A later render of the open form leaves the reader where they are.
    host?.querySelector<HTMLElement>('[data-record-field="name"] input')?.focus();
    await draw({ sections: sections(true), openAt: "place" });
    expect(focusedField()).toBe("name");
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("focuses the control of a multi choice, not the remove button of a chosen value", async () => {
    const chosen: RecordFormProps["sections"] = [
      { key: "places", title: "Places", fields: [{ key: "place", kind: "treeMulti", label: "Place", value: ["a"], nodes: [{ value: "a", label: "Hall A" }, { value: "b", label: "Hall B" }] }] },
    ];
    // The frame runs after the render settles, as a browser runs it, so the chosen value's chip is drawn first.
    vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => setTimeout(() => run(0), 0));
    await draw({ sections: chosen, openAt: "place" });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
      run(0);
      return 0;
    });
    expect(focusedField()).toBe("place");
    expect(document.activeElement?.getAttribute("role")).toBe("combobox");
  });

  it("opens at its top when no field is named and it stands as a page's own body", async () => {
    await draw({ sections: sections(true) });
    expect(focusedField()).toBeNull();
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  });

  it("starts at its first field when the reader opened it, without scrolling", async () => {
    await draw({ sections: sections(true), onCancel: () => {} });
    expect(focusedField()).toBe("name");
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    // A later render of the open form leaves the reader where they are.
    host?.querySelector<HTMLElement>('[data-record-field="place"] input')?.focus();
    await draw({ sections: sections(true), onCancel: () => {} });
    expect(focusedField()).toBe("place");
  });

  it("names a chosen node of a tree by its chosen label", async () => {
    const chosen: RecordFormProps["sections"] = [
      { key: "places", title: "Places", fields: [{ key: "place", kind: "treeMulti", label: "Place", value: ["f"], nodes: [{ value: "b", label: "Main", children: [{ value: "f", label: "3F", chosenLabel: "Main · 3F" }] }] }] },
    ];
    const drawn = await draw({ sections: chosen });
    expect(drawn?.textContent).toContain("Main · 3F");
  });
});
