import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/** A field notice is a string that takes the hint's place, or an object whose `warning` tone draws a warning line instead. */

let root: Root | undefined;
let host: HTMLElement | undefined;

const router: RouterAdapter = {
  navigate: () => undefined,
  getSearchParams: () => new URLSearchParams(),
  setSearchParams: () => undefined,
  useCurrentPath: () => "/policy",
  useBlocker: () => undefined,
};

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const keep = { kind: "number", key: "keep", label: "Keep", value: 12, min: 1, max: 36, hint: "Own hint" } as const;

function mount(fieldNotices: RecordFormProps["fieldNotices"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const form = createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections: [{ key: "s", fields: [keep] }], fieldNotices });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: form }) })));
}

const fieldOf = (key: string) => host?.querySelector(`[data-record-field="${key}"]`) as HTMLElement;

describe("field notices", () => {
  it("default: a string notice takes the hint's place as before", () => {
    mount(() => ({ keep: "Rank taken" }));
    const lines = fieldOf("keep").querySelectorAll('[data-slot="field-message"]');
    expect(lines).toHaveLength(1);
    expect(fieldOf("keep").querySelector('[data-slot="field-message"][data-variant="description"]')?.textContent).toBe("Rank taken");
  });

  it("default: without a notice the field's own hint is drawn", () => {
    mount(() => ({}));
    expect(fieldOf("keep").querySelector('[data-slot="field-message"][data-variant="description"]')?.textContent).toBe("Own hint");
  });

  it("a hint-tone object takes the hint's place like a string", () => {
    mount(() => ({ keep: { text: "Rank taken", tone: "hint" } }));
    expect(fieldOf("keep").querySelector('[data-slot="field-message"][data-variant="description"]')?.textContent).toBe("Rank taken");
  });

  it("a warning notice draws one warning line and no hint", () => {
    mount(() => ({ keep: { text: "Rank taken", tone: "warning" } }));
    const lines = fieldOf("keep").querySelectorAll('[data-slot="field-message"]');
    expect(lines).toHaveLength(1);
    expect(lines[0]?.getAttribute("data-variant")).toBe("warning");
    expect(lines[0]?.getAttribute("role")).toBe("status");
    expect(lines[0]?.textContent).toContain("Rank taken");
  });
});
