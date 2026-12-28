import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ClientRefusal, RecordForm, refusalTitleKey, type RecordFormSection } from "../record-form";
import type { RecordNotice } from "../record-blocks";
import { RecordFieldView } from "../record-form-fields";

/**
 * A refused save is told once. A refusal that marks fields of the form is told by the summary, whose
 * names go to their fields, and takes the reader to the first of them; one that marks none is told
 * by a banner that takes the focus. What a field was refused for goes when its value changes, in
 * one place for every kind of field.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom has neither, and the form finds a field by its key and scrolls it into view.
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(async () => {
  // A focus a form asked for in the next frame is given to the form that asked, not to the next test's.
  await frame();
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const sections = [
  {
    key: "s",
    title: "S",
    fields: [
      { key: "name", kind: "text" as const, label: "Name", value: "Ada", required: true },
      { key: "code", kind: "text" as const, label: "Code", value: "A1" },
      { key: "cards", kind: "repeat" as const, label: "Cards", initialRows: 1, rows: [{ label: "V-1" }, { label: "V-1" }], columns: [{ key: "label", kind: "text" as const, label: "Card label" }] },
    ],
  },
];

function mount(onSubmit: () => Promise<unknown>, drawn: readonly RecordFormSection[] = sections, notices?: readonly RecordNotice[]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Invite", submitLabel: "Send", sections: drawn, onSubmit, notices }) })));
}

const banner = () => host?.querySelector("[data-record-refusal]") as HTMLElement | null;

const text = () => host?.textContent ?? "";
const field = (key: string) => host?.querySelector(`[data-record-field="${key}"]`) as HTMLElement;
const button = (label: string) => [...(host?.querySelectorAll("button") ?? [])].find((one) => one.textContent === label) as HTMLButtonElement;
/** Lets the frame a focus waits for go by. */
const frame = () => act(async () => void (await new Promise((done) => requestAnimationFrame(() => done(1)))));

function type(input: HTMLInputElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function submit() {
  await act(async () => (host?.querySelector('button[type="submit"]') as HTMLButtonElement).click());
  await act(async () => void (await Promise.resolve()));
}

const refused = (...errors: { field: string; message: string; label?: string }[]) => () => Promise.reject(Object.assign(new Error("Validation failed"), { status: 400, errors }));

describe("a RecordForm whose save was refused over its fields", () => {
  it("names them once, in the summary, and takes the reader to the first", async () => {
    mount(refused({ field: "code", message: "Taken" }));
    await submit();
    await frame();
    expect(banner()).toBeNull();
    expect(text().split("formErrors.title").length).toBe(2);
    expect(document.activeElement).toBe(field("code").querySelector("input"));
  });

  it("names them in the order the form draws them, whatever order the server found them in", async () => {
    mount(refused({ field: "city", message: "Required", label: "City" }, { field: "code", message: "Taken" }, { field: "name", message: "Too short" }));
    await submit();
    expect(["Name", "Code", "City: Required"].map((one) => text().indexOf(one)).every((at, i, all) => at >= 0 && (i === 0 || at > (all[i - 1] ?? 0)))).toBe(true);
    expect([...(host?.querySelectorAll("button") ?? [])].map((one) => one.textContent).filter((one) => one === "Name" || one === "Code")).toEqual(["Name", "Code"]);
  });

  it("tells the only field there is at the field alone, and names one it does not draw", async () => {
    const only: readonly RecordFormSection[] = [{ key: "s", fields: [{ key: "code", kind: "text", label: "Code", value: "A1" }] }];
    mount(refused({ field: "code", message: "Taken" }), only);
    await submit();
    await frame();
    expect(text()).not.toContain("formErrors.title");
    expect(field("code").textContent).toContain("Taken");
    expect(document.activeElement).toBe(field("code").querySelector("input"));
    act(() => root?.unmount());
    host?.remove();
    mount(refused({ field: "city", message: "Required", label: "City" }), only);
    await submit();
    expect(text()).toContain("City: Required");
  });

  it("goes to a field whose name is pressed in the summary", async () => {
    mount(refused({ field: "name", message: "Too short" }, { field: "code", message: "Taken" }));
    await submit();
    await frame();
    act(() => button("Code").click());
    await frame();
    expect(document.activeElement).toBe(field("code").querySelector("input"));
  });

  it("tells a field it does not draw beside them, with what the server said of it", async () => {
    mount(refused({ field: "code", message: "Taken" }, { field: "city", message: "Required", label: "City" }));
    await submit();
    expect(text()).toContain("City: Required");
    expect(button("City: Required")).toBeUndefined();
  });

  it("counts them in the badge that would have said every required field is filled", async () => {
    mount(refused({ field: "code", message: "Taken" }));
    expect(text()).toContain("recordForm.progressDone");
    await submit();
    expect(text()).not.toContain("recordForm.progressDone");
    expect(text()).toContain("recordForm.progressFix");
    type(field("code").querySelector("input")!, "A2");
    expect(text()).toContain("recordForm.progressDone");
  });

  it("counts, and calls nothing done, while a warning of the form says that something is missing", () => {
    const notice = (tone: RecordNotice["tone"], when: boolean) => [{ key: "n", tone, title: "No approver", when }];
    mount(refused(), sections, notice("warning", true));
    expect(text()).toContain("recordForm.progressBadge 1 / 1");
    expect(text()).not.toContain("recordForm.progressDone");
    for (const quiet of [notice("warning", false), notice("info", true)]) {
      act(() => root?.unmount());
      host?.remove();
      mount(refused(), sections, quiet);
      expect(text()).toContain("recordForm.progressDone");
    }
  });

  it("drops what it said of a field once the field changes, and only that", async () => {
    mount(refused({ field: "name", message: "Too short" }, { field: "code", message: "Taken" }));
    await submit();
    type(field("code").querySelector("input")!, "A2");
    expect(field("code").textContent).not.toContain("Taken");
    expect(field("name").textContent).toContain("Too short");
    type(field("name").querySelector("input")!, "Ada Lovelace");
    expect(text()).not.toContain("formErrors.title");
  });

  it("goes to the refused cell of a list and drops its message when that cell changes", async () => {
    mount(refused({ field: "cards[1].label", message: "Twice in this list" }));
    await submit();
    await frame();
    const cells = () => [...field("cards").querySelectorAll("input")];
    expect(document.activeElement).toBe(cells()[1]);
    type(cells()[0]!, "V-0");
    expect(field("cards").textContent).toContain("Twice in this list");
    type(cells()[1]!, "V-2");
    expect(field("cards").textContent).not.toContain("Twice in this list");
  });

  it("brings the refused cell of a part into view, not the middle of a part taller than the screen", async () => {
    const exam: readonly RecordFormSection[] = [
      {
        key: "s",
        title: "S",
        fields: [
          { key: "name", kind: "text", label: "Name", value: "Ada" },
          {
            key: "exam",
            kind: "part",
            label: "Exam",
            value: {},
            render: (part) => ["draw", "minimum"].map((cell) => createElement(RecordFieldView, { key: cell, field: { key: `exam:${cell}`, kind: "number", label: cell }, value: 5, serverError: part.refused[`exam.${cell}`], onChange: () => undefined })),
          },
        ],
      },
    ];
    const scrolled: Element[] = [];
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
      scrolled.push(this);
    });
    mount(refused({ field: "exam.minimum", message: "100 at most" }), exam);
    await submit();
    await frame();
    expect(document.activeElement).toBe(field("exam:minimum").querySelector("input"));
    expect(scrolled.at(-1)).toBe(field("exam:minimum"));
    // The badge that counts what is left leads back to the same cell.
    scrolled.length = 0;
    act(() => button("recordForm.progressFix")?.click());
    await frame();
    expect(scrolled.every((one) => one === field("exam:minimum"))).toBe(true);
    scroll.mockRestore();
  });

  it("brings what was said of a part as a whole into view, where the part is higher than what is seen of the form", async () => {
    const exam: readonly RecordFormSection[] = [
      { key: "s", title: "S", fields: [{ key: "exam", kind: "part", label: "Exam", value: {}, render: () => createElement(RecordFieldView, { field: { key: "exam:name", kind: "text", label: "Section" }, value: "", onChange: () => undefined }) }] },
    ];
    let height = 2000;
    const size = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => ({ height, width: 0, top: 0, left: 0, right: 0, bottom: height, x: 0, y: 0, toJSON: () => ({}) }));
    const scrolled: Element[] = [];
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
      scrolled.push(this);
    });
    mount(refused({ field: "exam", message: "Pick a question" }), exam);
    await submit();
    await frame();
    expect(scrolled.at(-1)?.textContent).toBe("Pick a question");
    // One that stands whole in view is brought there whole.
    height = 100;
    await submit();
    await frame();
    expect(scrolled.at(-1)).toBe(field("exam"));
    size.mockRestore();
    scroll.mockRestore();
  });

  it("looks once more where the form went on growing over the field, and leaves a reader who went on", async () => {
    let top = 0;
    const size = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => ({ height: 20, width: 0, top, left: 0, right: 0, bottom: top + 20, x: 0, y: top, toJSON: () => ({}) }));
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => undefined);
    const settled = () => act(async () => void (await new Promise((done) => setTimeout(done, 350))));
    mount(refused({ field: "name", message: "Taken" }));
    await submit();
    await frame();
    const once = scroll.mock.calls.length;
    await settled();
    expect(scroll).toHaveBeenCalledTimes(once);

    await submit();
    await frame();
    const again = scroll.mock.calls.length;
    top = window.innerHeight + 40;
    await settled();
    expect(scroll).toHaveBeenCalledTimes(again + 1);

    await submit();
    await frame();
    const left = scroll.mock.calls.length;
    act(() => (document.activeElement as HTMLElement).blur());
    await settled();
    expect(scroll).toHaveBeenCalledTimes(left);
    size.mockRestore();
    scroll.mockRestore();
  });

  it("drops what it said of a list as a whole when a row is added", async () => {
    mount(refused({ field: "cards", message: "Add one more" }));
    await submit();
    expect(field("cards").textContent).toContain("Add one more");
    act(() => button("recordForm.addRow").click());
    expect(field("cards").textContent).not.toContain("Add one more");
  });
});

describe("a RecordForm whose save failed over none of its fields", () => {
  it("heads a refusal of the page's own check as a check, and moves the focus to the banner", async () => {
    mount(() => Promise.reject(new ClientRefusal([{ field: "owner", message: "Pick an owner" }])));
    await submit();
    expect(banner()?.textContent).toContain("recordForm.refusedCheck");
    expect(banner()?.textContent).toContain("Pick an owner");
    expect(text()).not.toContain("formErrors.title");
    // The banner inside is the one alert: a host with the role too would have the refusal read twice.
    expect(banner()?.getAttribute("role")).toBeNull();
    expect(banner()?.querySelectorAll('[role="alert"]').length).toBe(1);
    expect(document.activeElement).toBe(banner());
  });

  it("heads a refusal the server answered as the server's, and keeps it while the reader types", async () => {
    mount(() => Promise.reject(new Error("The bucket does not exist")));
    await submit();
    expect(banner()?.textContent).toContain("recordForm.refusedWhole");
    expect(banner()?.textContent).not.toContain("recordForm.refusedCheck");
    expect(banner()?.textContent).toContain("The bucket does not exist");
    expect(document.activeElement).toBe(banner());
    const code = field("code").querySelector("input")!;
    act(() => code.focus());
    type(code, "A2");
    expect(banner()?.textContent).toContain("The bucket does not exist");
    expect(document.activeElement).toBe(code);
  });

  it("does not call a server it could not reach a refusal, nor repeat the browser's English", async () => {
    mount(() => Promise.reject(new TypeError("Failed to fetch")));
    await submit();
    expect(banner()?.textContent).toContain("recordForm.unconfirmed");
    expect(banner()?.textContent).toContain("failure.unreachable");
    expect(text()).not.toContain("Failed to fetch");
  });

  it("heads each with words of its own", () => {
    const none = { fields: {}, labels: {}, paths: {}, keys: {} };
    expect(refusalTitleKey({ ...none, source: "server", failure: "broken", message: "x" })).toBe("recordForm.unconfirmed");
    expect(refusalTitleKey({ ...none, source: "server", message: "No such bucket" })).toBe("recordForm.refusedWhole");
    expect(refusalTitleKey({ ...none, source: "client" })).toBe("recordForm.refusedCheck");
  });

  it("draws no banner while nothing was refused", async () => {
    mount(() => Promise.resolve());
    await submit();
    expect(banner()).toBeNull();
  });
});
