import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";
import type { RecordFormField } from "../record-form-types";

/**
 * A screen's own rule on the answers of a question waited for the form's check: the reader was told of the picture that
 * was refused, put it away, pressed again and only then read that no right answer was chosen. `submitCheck` is run at the
 * same press, and one press names all there is to put right.
 */

let root: Root | undefined;
let host: HTMLElement;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.scrollTo = vi.fn();
});

afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  root = undefined;
});

const source = { basePath: "/api/v1/doc", group: "g", tempEntityId: "t1" };
const picture: RecordFormField = { key: "imageId", kind: "image", label: "Picture", source, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } };
const text: RecordFormField = { key: "text", kind: "text", label: "Question", required: true, value: "Which door?" };
const answers = (columns: readonly RecordFormField[] = [{ key: "wording", kind: "text", label: "Answer" }]): RecordFormField => ({ key: "options", kind: "repeat", label: "Answers", initialRows: 2, columns });
const PICK = "Choose the right answer";
const noneRight: RecordFormProps["submitCheck"] = () => [{ field: "options", message: PICK }];

function mount(fields: readonly RecordFormField[], props: Partial<RecordFormProps>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Question", submitLabel: "Save", sections: [{ key: "s", title: "All", fields }], ...props }) })));
}
const field = (key: string) => host.querySelector<HTMLElement>(`[data-record-field="${key}"]`)!;
const submit = () => act(async () => void host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
const frame = () => act(async () => void (await new Promise((done) => requestAnimationFrame(done))));
/** Gives a picture field a file of another type, which it refuses before anything is sent. */
async function pickWrongFile(within: HTMLElement) {
  const input = within.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, "files", { configurable: true, value: [new File(["x"], "a.pdf", { type: "application/pdf" })] });
  await act(async () => void input.dispatchEvent(new Event("change", { bubbles: true })));
  await vi.waitFor(() => expect(within.textContent).toContain("recordForm.image.wrongType"));
}
/** The fields the summary over the form names. */
const summary = () => [...host.querySelectorAll("p")].find((one) => one.textContent === "formErrors.title")?.parentElement?.querySelectorAll("button") ?? [];
const named = () => [...summary()].map((one) => one.textContent);

describe("the screen's check of a whole save", () => {
  it("is told at the press that tells of a refused picture, on its own field and in the summary", async () => {
    const onSubmit = vi.fn();
    mount([text, picture, answers()], { onSubmit, submitCheck: noneRight });
    await pickWrongFile(field("imageId"));
    expect(field("options").textContent).not.toContain(PICK);
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(field("imageId").textContent).toContain("recordForm.image.wrongType");
    expect(field("options").textContent).toContain(PICK);
    expect(named()).toEqual(["Picture", "Answers"]);
  });

  it("is told beside a required field left empty, and the first of the two in the form takes the reader", async () => {
    const onSubmit = vi.fn();
    mount([answers(), { ...text, value: "" } as RecordFormField], { onSubmit, submitCheck: noneRight });
    await submit();
    await frame();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(field("text").textContent).toContain("recordForm.errors.required");
    expect(field("options").textContent).toContain(PICK);
    expect(named()).toEqual(["Answers", "Question"]);
    expect(field("options").contains(document.activeElement)).toBe(true);
  });

  it("is told of a list whose own row holds a refused picture: the row says that, and the list the rest", async () => {
    mount([text, answers([picture, { key: "right", kind: "switch", label: "Right" }])], { onSubmit: vi.fn(), submitCheck: noneRight });
    await pickWrongFile(host.querySelector<HTMLElement>('[data-repeat-row="0"]')!);
    await submit();
    expect(field("options").textContent).toContain("recordForm.image.wrongType");
    expect(field("options").textContent).toContain(PICK);
    expect(named()).toEqual(["Answers"]);
  });

  it("names a cell, stays where a cell beside it is empty, and goes once that value changes", async () => {
    const onSubmit = vi.fn();
    const rows: RecordFormField = { ...answers([{ key: "text", kind: "text", label: "Answer", required: true }]), rows: [{ text: "Left" }, { text: "" }] } as RecordFormField;
    mount([text, rows], { onSubmit, submitCheck: (values) => ((values.options as { text: string }[])[0]?.text === "Left" ? [{ field: "options[0].text", message: "Written as the question is" }, { field: "options", message: PICK }] : []) });
    await submit();
    const row = (index: number) => host.querySelector<HTMLElement>(`[data-repeat-row="${index}"]`)!;
    expect(row(0).textContent).toContain("Written as the question is");
    expect(row(1).textContent).toContain("recordForm.errors.required");
    expect(field("options").textContent).toContain(PICK);
    const type = (index: number, value: string) =>
      act(async () => {
        const input = row(index).querySelector("input")!;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    await type(0, "Right");
    await type(1, "Ahead");
    expect(field("options").textContent).not.toContain(PICK);
    await submit();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("holds the second way to finish as it holds the first, and tells nothing before a press", async () => {
    const also = vi.fn();
    mount([text, answers()], { onSubmit: vi.fn(), submitCheck: noneRight, submitAlso: { label: "Keep", onSubmit: also } });
    expect(host.textContent).not.toContain(PICK);
    await act(async () => [...host.querySelectorAll<HTMLButtonElement>("button")].find((one) => one.textContent === "Keep")!.click());
    expect(also).not.toHaveBeenCalled();
    expect(field("options").textContent).toContain(PICK);
  });
});
