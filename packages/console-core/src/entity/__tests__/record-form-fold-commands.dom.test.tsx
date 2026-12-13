import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordForm, RecordFormSections, useRecordFormValues, type RecordFormProps } from "../record-form";
import type { RecordFormSection } from "../record-form-types";

/**
 * A section's badges (on a foldable section while it is folded, on a plain one at the end of its
 * title line), a plain section's header action, and the open-all and close-all buttons.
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

const onSubmit = vi.fn();
const onSources = vi.fn();
const badgesOfB = vi.fn<NonNullable<RecordFormSection["badges"]>>();
const changedBadge: NonNullable<RecordFormSection["badges"]> = (state) => (state.changed.length ? [{ label: `Changed ${state.changed.length}`, tone: "info" }] : []);

beforeEach(() => {
  onSubmit.mockClear();
  onSources.mockClear();
  badgesOfB.mockReset();
  badgesOfB.mockImplementation(changedBadge);
});

const sections = (decorated: boolean): RecordFormSection[] => [
  {
    key: "overview",
    title: "Overview",
    fields: [{ key: "o", kind: "text", label: "O", value: "" }],
    ...(decorated ? { badges: () => [{ label: "Unified", tone: "neutral" as const }], action: { label: "View sources", onClick: onSources } } : {}),
  },
  { key: "a", title: "Section A", foldable: true, fields: [{ key: "x", kind: "text", label: "X", value: "", required: true }], ...(decorated ? { badges: changedBadge } : {}) },
  { key: "b", title: "Section B", foldable: true, fields: [{ key: "y", kind: "text", label: "Y", value: "" }], ...(decorated ? { badges: (state) => badgesOfB(state) } : {}) },
];

function mount(props: Partial<RecordFormProps> = {}, decorated = true) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const form = createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections: sections(decorated), onSubmit, ...props });
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: form }) })));
}

const head = (key: string) => host?.querySelector(`[data-record-section="${key}"] button[aria-expanded]`) as HTMLButtonElement;
const inputOf = (key: string) => host?.querySelector(`[data-record-field="${key}"] input`) as HTMLInputElement;
const submitButton = () => host?.querySelector('button[type="submit"]') as HTMLButtonElement;
const buttonNamed = (within: Element | null | undefined, text: string) => [...(within?.querySelectorAll("button") ?? [])].find((one) => (one.getAttribute("aria-label") ?? one.textContent)?.includes(text)) as HTMLButtonElement;
/** The row a plain section's title stands on: the title's own parent. */
const titleLineOf = (key: string) => [...(host?.querySelectorAll("h3") ?? [])].find((one) => one.textContent?.includes(key === "overview" ? "Overview" : key))?.parentElement as HTMLElement;
const nextFrame = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))));

function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function press(button: Element | null | undefined) {
  await act(async () => (button as HTMLElement).click());
  await act(async () => void (await Promise.resolve()));
}

describe("section badges and action", () => {
  it("shows a foldable section's badges only while it is folded", async () => {
    mount();
    type(inputOf("y"), "typed");
    expect(head("b").textContent).not.toContain("Changed 1");
    await press(head("b"));
    expect(head("b").querySelector('[data-slot="console-form-fold-badges"]')?.textContent).toContain("Changed 1");
    expect(head("b").querySelector('[data-slot="status-badge"]')?.getAttribute("data-tone")).toBe("info");
    await press(head("b"));
    expect(head("b").querySelector('[data-slot="console-form-fold-badges"]')).toBeNull();
  });

  it("keeps the badges on an open section that declares badgesWhenOpen, and on it folded", async () => {
    mount({ sections: sections(true).map((section) => (section.key === "b" ? { ...section, badgesWhenOpen: true } : section)) });
    expect(head("b").querySelector('[data-slot="console-form-fold-badges"]')).toBeNull();
    type(inputOf("y"), "typed");
    expect(head("b").getAttribute("aria-expanded")).toBe("true");
    expect(head("b").querySelector('[data-slot="console-form-fold-badges"]')?.textContent).toContain("Changed 1");
    await press(head("b"));
    expect(head("b").querySelector('[data-slot="console-form-fold-badges"]')?.textContent).toContain("Changed 1");
    // A section that does not declare it still shows its badges only while folded.
    type(inputOf("x"), "typed");
    expect(head("a").querySelector('[data-slot="console-form-fold-badges"]')).toBeNull();
  });

  it("hands the badges the changed and erring keys", async () => {
    mount();
    type(inputOf("y"), "typed");
    await press(submitButton());
    expect(badgesOfB).toHaveBeenLastCalledWith(expect.objectContaining({ changed: ["y"], errors: ["x"] }));
  });

  it("draws a plain section's badges and action on its title line", async () => {
    mount();
    const title = titleLineOf("overview");
    expect(title.textContent).toContain("Unified");
    await press(buttonNamed(title, "View sources"));
    expect(onSources).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("a foldable section ignores the action", async () => {
    mount({ sections: [{ key: "a", title: "Section A", foldable: true, fields: [{ key: "x", kind: "text", label: "X", value: "" }], action: { label: "View sources", onClick: onSources } }] });
    expect(host?.textContent).not.toContain("View sources");
  });
});

describe("open all and close all", () => {
  it("folds and opens every foldable section at once and leaves the plain one", async () => {
    mount({ foldAll: true });
    await press(buttonNamed(host, "recordForm.closeAll"));
    expect([head("a"), head("b")].map((one) => one.getAttribute("aria-expanded"))).toEqual(["false", "false"]);
    expect(host?.textContent).toContain("Overview");
    await press(buttonNamed(host, "recordForm.openAll"));
    expect([head("a"), head("b")].map((one) => one.getAttribute("aria-expanded"))).toEqual(["true", "true"]);
  });

  it("a submit opens a section close-all folded over its error", async () => {
    mount({ foldAll: true });
    await press(buttonNamed(host, "recordForm.closeAll"));
    await press(submitButton());
    await nextFrame();
    expect(head("a").getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(inputOf("x"));
  });
});

describe("the first foldable section changing", () => {
  it("keeps the next foldable section folded when the first one's fields go", async () => {
    mount({
      foldAll: true,
      sections: [
        { key: "overview", title: "Overview", fields: [{ key: "o", kind: "text", label: "O", value: "" }] },
        { key: "a", title: "Section A", foldable: true, fields: [{ key: "x", kind: "text", label: "X", value: "", shownWhen: { field: "o", filled: false } }] },
        { key: "b", title: "Section B", foldable: true, fields: [{ key: "y", kind: "text", label: "Y", value: "" }] },
      ],
    });
    await press(head("b"));
    expect(head("b").getAttribute("aria-expanded")).toBe("false");
    type(inputOf("o"), "typed");
    expect(head("a")).toBeNull();
    expect(head("b").getAttribute("aria-expanded")).toBe("false");
    expect(buttonNamed(host, "recordForm.closeAll")).toBeDefined();
  });
});

describe("the error summary of RecordFormSections", () => {
  it("translates the code of a key whose field is outside the sections it draws", async () => {
    const wide: RecordFormSection[] = [
      { key: "a", fields: [{ key: "x", kind: "text", label: "X", value: "kept" }] },
      { key: "b", fields: [{ key: "hidden", kind: "text", label: "Hidden", value: "", required: true }] },
    ];
    function Harness() {
      const form = useRecordFormValues(wide);
      return createElement("div", null, createElement("button", { type: "button", "data-test": "show", onClick: () => form.showErrors() }), createElement(RecordFormSections, { sections: [wide[0]!], form }));
    }
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root?.render(createElement(UIProvider, { children: createElement(Harness) })));
    await press(host.querySelector('[data-test="show"]'));
    expect(host.textContent).toContain("recordForm.errors.required");
  });
});

describe("a form using none of these options", () => {
  it("draws no fold buttons without foldAll, and a header without badges keeps its markup", () => {
    mount({}, false);
    expect(host?.querySelector('[data-part="console-form-fold-all"]')).toBeNull();
    expect([...head("a").children].map((one) => one.tagName)).toEqual(["SPAN", "svg"]);
    expect(host?.querySelector('[data-slot="console-form-fold-badges"]')).toBeNull();
  });
});
