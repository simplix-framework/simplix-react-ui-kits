import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterContext, STATUS_TONES, UIProvider, type RouterAdapter } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { NoticeDeclaration, NoticeDismissalsProvider, NoticeMenu, NoticeRegistryProvider, type NoticeDismissals } from "../../notice";
import { RecordForm, type RecordFormProps } from "../record-form";
import { fieldInfoStyle } from "../record-field-info.style";

/**
 * The button beside a field's name is the kit's existing info control, not a look of its own: the
 * page header's notice control of the `info` kind. Both are drawn on one page here and compared, so
 * a change to either that the other does not take fails.
 *
 * <p>The field's alert state is that control's own tinted state at the `danger` tone, the tone the
 * header's `danger` control takes while one of its cards is put away.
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
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  Element.prototype.releasePointerCapture = vi.fn();
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

type Field = RecordFormProps["sections"][number]["fields"][number];

const keep = { kind: "number", key: "keep", label: "Keep", value: 12, min: 1, max: 36, required: true, info: { text: "Why twelve" } } as const satisfies Field;
/** A grid section draws the button only on a label line a kit field owns; a unit field is one. */
const units = { key: "keepUnit", value: "MONTH", options: [{ value: "MONTH", label: "months", min: 1, max: 36 }] };
const keepInUnits = { ...keep, units } as const satisfies Field;

/** One card of each of the two kinds the comparison needs, both put away, so both controls are drawn. */
const dismissals: NoticeDismissals = {
  ready: true,
  isHidden: () => true,
  hiddenKeys: ["test.info", "test.danger"],
  hide: () => undefined,
  show: () => undefined,
};

function Page({ rows }: { readonly rows: boolean }): ReactNode {
  return createElement(
    NoticeDismissalsProvider,
    { value: dismissals },
    createElement(
      NoticeRegistryProvider,
      null,
      createElement(NoticeDeclaration, { notice: { noticeKey: "test.info", kind: "info", title: "Info card" } }),
      createElement(NoticeDeclaration, { notice: { noticeKey: "test.danger", kind: "danger", title: "Danger card" } }),
      createElement("header", { "data-testid": "page-header" }, createElement(NoticeMenu)),
      createElement(RecordForm, { title: "Policy", submitLabel: "Save", sections: [{ key: "s", rows, fields: [rows ? keep : keepInUnits] }], onCancel: vi.fn() }),
    ),
  );
}

function mount(rows: boolean) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RouterContext.Provider, { value: router, children: createElement(Page, { rows }) }) })));
}

/** The header draws its controls loudest first (`danger`, `warning`, `info`, `help`); two are drawn here. */
const headerControls = () => [...(host?.querySelectorAll('[data-testid="page-header"] button') ?? [])] as HTMLButtonElement[];
const dangerControl = () => headerControls()[0] as HTMLButtonElement;
const infoControl = () => headerControls()[1] as HTMLButtonElement;
const fieldInfo = () => host?.querySelector('[data-part="console-field-info"]') as HTMLButtonElement;

/** The framework button's own axes, as it writes them on the element. */
const buttonAxes = (button: HTMLElement) => ({
  slot: button.getAttribute("data-slot"),
  variant: button.getAttribute("data-variant"),
  size: button.getAttribute("data-size"),
});
/** The header adds a spring-in to its control as the card it now holds folds away; that is where it stands, not how it looks. */
const PLACEMENT = new Set(["animate-in", "fade-in-0", "slide-in-from-bottom-1"]);
const classesOf = (element: Element, drop: ReadonlySet<string> = new Set()) =>
  [...element.classList].filter((name) => !drop.has(name) && !name.startsWith("lucide")).sort();
const tone = (name: keyof typeof STATUS_TONES) => new Set(STATUS_TONES[name].icon.split(" "));
const glyphOf = (button: HTMLElement) => button.querySelector("svg") as SVGElement;

function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function submitEmpty() {
  type(host?.querySelector('[data-record-field="keep"] input') as HTMLInputElement, "");
  const submit = host?.querySelector<HTMLButtonElement>('button[type="submit"]');
  await act(async () => submit?.click());
  await act(async () => void (await Promise.resolve()));
}

describe("the field info part", () => {
  it("adds no look: it only names the element and marks the alert state", () => {
    expect(fieldInfoStyle.base).toBe("");
    for (const values of Object.values(fieldInfoStyle.variants ?? {})) {
      for (const classes of Object.values(values as Record<string, string>)) expect(classes).toBe("");
    }
  });
});

describe.each([
  ["a settings row", true],
  ["a grid section", false],
])("the field info button in %s", (_where, rows) => {
  it("is the framework button the header's info control is, at the same variant and size", () => {
    mount(rows);
    expect(buttonAxes(fieldInfo())).toEqual(buttonAxes(infoControl()));
    expect(buttonAxes(fieldInfo())).toEqual({ slot: "button", variant: "ghost", size: "icon-sm" });
  });

  it("carries the info control's classes, with nothing of its own", () => {
    mount(rows);
    expect(classesOf(fieldInfo())).toEqual(classesOf(infoControl(), PLACEMENT));
  });

  it("draws the info control's glyph at its size, untinted while the field is fine", () => {
    mount(rows);
    expect(glyphOf(fieldInfo()).innerHTML).toBe(glyphOf(infoControl()).innerHTML);
    expect(classesOf(glyphOf(fieldInfo()))).toEqual(classesOf(glyphOf(infoControl()), tone("info")));
  });

  it("takes the danger control's tint while its field shows an error", async () => {
    mount(rows);
    await submitEmpty();
    expect(fieldInfo().getAttribute("data-part-alerted")).toBe("true");
    expect(classesOf(glyphOf(fieldInfo()))).toEqual(classesOf(glyphOf(dangerControl())));
    expect(buttonAxes(fieldInfo())).toEqual(buttonAxes(dangerControl()));
  });
});
