import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

/**
 * The fold-all controls drawn as icon buttons named by their words, and `titleHidden`: no visible
 * heading and no empty header row, the title kept for assistive technology. A form without the
 * option draws its title as before.
 */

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
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    run(0);
    return 0;
  });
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

const plain: RecordFormProps["sections"] = [{ key: "s", fields: [{ key: "x", kind: "text", label: "X", value: "" }] }];
const required: RecordFormProps["sections"] = [{ key: "s", fields: [{ key: "x", kind: "text", label: "X", value: "", required: true }] }];
const foldable: RecordFormProps["sections"] = [
  { key: "a", title: "Section A", foldable: true, fields: [{ key: "x", kind: "text", label: "X", value: "" }] },
  { key: "b", title: "Section B", foldable: true, fields: [{ key: "y", kind: "text", label: "Y", value: "" }] },
];

function mount(props: Partial<RecordFormProps> = {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const form = createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections: plain, ...props });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: form }) })));
}

function visibleText(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  copy.querySelectorAll(".sr-only").forEach((hidden) => hidden.remove());
  return copy.textContent?.trim() ?? "";
}

const header = () => host?.querySelector('[data-crud-slot="header"]');
const titleHeading = () => [...(host?.querySelectorAll("h4") ?? [])].find((one) => one.textContent === "Policy");

describe("the fold-all controls", () => {
  it("are icon buttons named by the kit's words, in the verb's icon-only form", () => {
    mount({ sections: foldable, foldAll: true });
    const row = host?.querySelector('[data-part="console-form-fold-all"]');
    const buttons = [...(row?.querySelectorAll("button") ?? [])];
    expect(buttons.map((one) => one.getAttribute("aria-label"))).toEqual(["recordForm.openAll", "recordForm.closeAll"]);
    expect(buttons.map(visibleText)).toEqual(["", ""]);
    expect(buttons.map((one) => one.getAttribute("data-size"))).toEqual(["icon-sm", "icon-sm"]);
    expect(buttons.map((one) => one.getAttribute("data-variant"))).toEqual(["outline", "outline"]);
    expect(buttons.map((one) => one.querySelector("svg")?.getAttribute("class") ?? "")).toEqual([
      expect.stringContaining("lucide-chevrons-up-down"),
      expect.stringContaining("lucide-chevrons-down-up"),
    ]);
  });

  it("still fold and unfold every section", async () => {
    mount({ sections: foldable, foldAll: true });
    const [openAll, closeAll] = [...(host?.querySelectorAll('[data-part="console-form-fold-all"] button') ?? [])] as HTMLButtonElement[];
    const heads = () => [...(host?.querySelectorAll("[data-record-section] button[aria-expanded]") ?? [])].map((one) => one.getAttribute("aria-expanded"));
    await act(async () => closeAll!.click());
    expect(heads()).toEqual(["false", "false"]);
    await act(async () => openAll!.click());
    expect(heads()).toEqual(["true", "true"]);
  });
});

describe("a form with its title hidden", () => {
  it("draws no visible heading and no header row when nothing else stands in it", () => {
    mount({ titleHidden: true });
    expect(header()).toBeNull();
    const heading = titleHeading();
    expect(heading).toBeDefined();
    expect(heading?.classList.contains("sr-only")).toBe(true);
    expect(host?.textContent).toContain("Policy");
  });

  it("keeps the required-fields line in the header, without the visible title", () => {
    mount({ titleHidden: true, sections: required });
    const head = header();
    expect(head?.querySelector("[data-form-progress]")).not.toBeNull();
    expect(head ? visibleText(head) : "").not.toContain("Policy");
    expect(titleHeading()?.classList.contains("sr-only")).toBe(true);
  });

  it("keeps the close control in the header, alone", () => {
    mount({ titleHidden: true, onCancel: () => undefined });
    const head = header();
    expect(head?.querySelectorAll("button")).toHaveLength(1);
    expect(head ? visibleText(head) : "").toBe("");
    expect(titleHeading()?.classList.contains("sr-only")).toBe(true);
  });
});

describe("a form without the option", () => {
  it("draws its title as the visible heading of its header", () => {
    mount();
    const heading = titleHeading();
    expect(heading?.classList.contains("sr-only")).toBe(false);
    expect(header()?.contains(heading ?? null)).toBe(true);
  });
});
