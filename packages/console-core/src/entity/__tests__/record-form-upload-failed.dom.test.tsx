import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, configureAttachmentTransport } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ActionDialog } from "../../page/action-dialog";
import { RecordForm, type RecordFormProps } from "../record-form";
import type { RecordFormField } from "../record-form-types";

/**
 * A file that could not be uploaded stays in its field, and the field's value does not name it: a save
 * sent then would write the record without the file and say that it was saved. The form takes it as an
 * error of that field, wherever the field stands.
 */

let root: Root | undefined;
let host: HTMLElement;
/** What the endpoint answers an upload with, one entry a call. */
let answers: (() => Promise<unknown>)[] = [];
const upload = vi.fn(() => (answers.shift() ?? (() => Promise.reject(new Error("no answer was prepared"))))());
const refuse = () => Promise.reject(new Error("only a video is taken"));
const take = (attachmentId: string) => () => Promise.resolve({ attachmentId, originalName: "a.pdf", mimeType: "application/pdf", fileSize: 3 });

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("CSS", { escape: (value: string) => value });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  URL.createObjectURL = vi.fn(() => "blob:picture");
  URL.revokeObjectURL = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

beforeEach(() => {
  upload.mockClear();
  answers = [];
  configureAttachmentTransport({ fetchBlob: async () => new Blob(["x"]), upload: upload as never });
});

afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  document.body.innerHTML = "";
  root = undefined;
});

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const source = { basePath: "/api/v1/doc", group: "g", tempEntityId: "t1" };
const name: RecordFormField = { key: "name", kind: "text", label: "Name", required: true, value: "Ada" };
const file = (key = "fileId"): RecordFormField => ({ key, kind: "file", label: "File", source, accept: { maxFileSize: 1000, mimeTypes: ["application/pdf"] } });
const image: RecordFormField = { key: "imageId", kind: "image", label: "Picture", source, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } };
const sealed: RecordFormField = { key: "sealedId", kind: "sealedFile", label: "ID", source, accept: { maxFileSize: 1000, mimeTypes: ["application/pdf"] } };
const HELD = "recordForm.errors.uploadFailed";

async function draw(node: ReturnType<typeof createElement>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root?.render(createElement(UIProvider, { children: node })));
}
const mount = (fields: readonly RecordFormField[], props: Partial<RecordFormProps> = {}) => draw(createElement(RecordForm, { title: "Doc", submitLabel: "Save", sections: [{ key: "s", fields }], ...props }));

const field = (key: string) => document.querySelector<HTMLElement>(`[data-record-field="${key}"]`)!;
/** Picks a file in the field of a key, and waits until its upload was answered. */
async function pick(key: string, type = "application/pdf", within: HTMLElement = field(key)) {
  const input = within.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, "files", { configurable: true, value: [new File([type === "image/png" ? PNG : "x"], type === "image/png" ? "a.png" : "a.pdf", { type })] });
  const calls = upload.mock.calls.length;
  await act(async () => void input.dispatchEvent(new Event("change", { bubbles: true })));
  await vi.waitFor(() => expect(upload.mock.calls.length).toBe(calls + 1));
  await act(async () => undefined);
}
const submit = () => act(async () => void document.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
const press = (button: HTMLElement | null | undefined) => act(async () => button?.click());
/** The control of a failed file's row that does what a name says. */
const control = (what: RegExp, within: ParentNode = document) => [...within.querySelectorAll<HTMLButtonElement>('[data-status="error"] button')].find((one) => what.test(one.getAttribute("aria-label") ?? "")) ?? null;
const again = (within?: ParentNode) => control(/\.retry$/, within);
const frame = () => act(async () => void (await new Promise((done) => requestAnimationFrame(done))));

describe("a RecordForm with a file that could not be uploaded", () => {
  it("holds the save as an error of the field, says so there and at its head, and leads to the way to send it again", async () => {
    const onSubmit = vi.fn();
    answers = [refuse, take("f1")];
    await mount([name, file()], { onSubmit });
    expect(host.textContent).toContain("recordForm.progressDone");

    await pick("fileId");
    expect(field("fileId").textContent).toContain(HELD);
    expect(host.textContent).not.toContain("recordForm.progressDone");
    expect(host.textContent).toContain("recordForm.progressFix");
    // The button is not dead: a press says where it stopped.
    expect(document.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false);
    await submit();
    await frame();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(again()).not.toBeNull();
    expect(document.activeElement).toBe(again());

    await press(again());
    await vi.waitFor(() => expect(host.textContent).not.toContain(HELD));
    expect(host.textContent).toContain("recordForm.progressDone");
    await submit();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ fileId: { fileId: "f1" } });
  });

  it("holds it over a required field's own sentence, and a removed file gives that one back", async () => {
    answers = [refuse];
    await mount([{ ...file(), required: true } as RecordFormField], { onSubmit: vi.fn() });
    await pick("fileId");
    await submit();
    expect(field("fileId").textContent).toContain(HELD);
    expect(field("fileId").textContent).not.toContain("recordForm.errors.required");
    await press(control(/\.delete$/));
    await press([...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find((one) => one.textContent === "file.remove.confirm"));
    await vi.waitFor(() => expect(field("fileId").textContent).not.toContain(HELD));
    expect(field("fileId").textContent).toContain("recordForm.errors.required");
  });

  it("holds an image and a sealed file the same way, each saying its own reason, until the row is put away", async () => {
    for (const [one, type, reason] of [[image, "image/png", "recordForm.image.uploadFailed"], [sealed, "application/pdf", "recordForm.sealedFile.uploadFailed"]] as const) {
      const onSubmit = vi.fn();
      answers = [refuse];
      await mount([name, one], { onSubmit });
      await pick(one.key, type);
      expect(field(one.key).textContent).toContain(`${reason} only a video is taken`);
      expect(host.textContent).toContain("recordForm.progressFix");
      await submit();
      await frame();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(again());
      await press(field(one.key).querySelector<HTMLButtonElement>('button[aria-label="recordForm.file.dismiss"]'));
      await submit();
      expect(onSubmit).toHaveBeenCalledTimes(1);
      act(() => root?.unmount());
      host.remove();
    }
  });

  it("holds it for a file the field refused before it was sent, as for one the server refused, until another was chosen or it was cleared", async () => {
    const refused = [
      [image, new File(["x"], "a.pdf", { type: "application/pdf" }), "a.pdf: recordForm.image.wrongType"],
      [image, new File(["no picture"], "b.png", { type: "image/png" }), "b.png: recordForm.file.notPicture"],
      [image, new File([PNG, "x".repeat(2000)], "c.png", { type: "image/png" }), "c.png: recordForm.image.tooLarge"],
      [sealed, new File([PNG], "d.png", { type: "image/png" }), "d.png: recordForm.sealedFile.wrongType"],
    ] as const;
    for (const [one, picked, reason] of refused) {
      const onSubmit = vi.fn();
      await mount([name, one], { onSubmit });
      const input = field(one.key).querySelector<HTMLInputElement>('input[type="file"]')!;
      Object.defineProperty(input, "files", { configurable: true, value: [picked] });
      await act(async () => void input.dispatchEvent(new Event("change", { bubbles: true })));
      await vi.waitFor(() => expect(field(one.key).textContent).toContain(reason));
      expect(upload).not.toHaveBeenCalled();
      expect(host.textContent).toContain("recordForm.progressFix");
      await submit();
      await frame();
      expect(onSubmit).not.toHaveBeenCalled();
      // The same file is refused again, so the row offers another one and no second try.
      expect(again()).toBeNull();
      expect(document.activeElement).toBe(control(/\.replace$/));
      await press(field(one.key).querySelector<HTMLButtonElement>('button[aria-label="recordForm.file.dismiss"]'));
      await submit();
      expect(onSubmit).toHaveBeenCalledTimes(1);
      act(() => root?.unmount());
      host.remove();
    }
  });

  it("holds the save for a picture in a row of a repeated field, whichever row it failed in", async () => {
    const onSubmit = vi.fn();
    answers = [refuse, take("f2")];
    await mount([name, { key: "options", kind: "repeat", label: "Options", initialRows: 2, columns: [image] }], { onSubmit });
    const rows = () => [...field("options").querySelectorAll<HTMLElement>("[data-repeat-row]")];
    await pick("imageId", "image/png", rows()[0]);
    // A picture that arrived in the next row does not speak for the one that did not.
    await pick("imageId", "image/png", rows()[1]);
    expect(field("options").textContent).toContain(HELD);
    await submit();
    await frame();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(again(rows()[0]));
  });

  it("keeps a failed file and an upload on its way while another tab is open", async () => {
    const onSubmit = vi.fn();
    let finish: (record: unknown) => void = () => undefined;
    answers = [refuse, () => new Promise((resolve) => { finish = resolve; })];
    const onValuesChange = vi.fn();
    await mount([], { onSubmit, onValuesChange, tabs: [{ key: "files", label: "Files" }, { key: "exam", label: "Exam" }], sections: [{ key: "a", tab: "files", fields: [file("first"), file("second")] }, { key: "b", tab: "exam", fields: [name] }] });
    const tab = (index: number) => act(async () => void document.querySelectorAll<HTMLElement>('[role="tab"]')[index]!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 })));
    await pick("first");
    await pick("second");
    await tab(1);
    expect(field("name")).not.toBeNull();
    expect(field("first").closest<HTMLElement>('[role="tabpanel"]')?.hidden).toBe(true);
    await act(async () => finish({ attachmentId: "f2", originalName: "a.pdf", mimeType: "application/pdf", fileSize: 3 }));
    expect(onValuesChange.mock.lastCall?.[0]).toMatchObject({ second: { fileId: "f2" } });

    await submit();
    await frame();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(field("first").closest<HTMLElement>('[role="tabpanel"]')?.hidden).toBe(false);
    expect(document.activeElement).toBe(again(field("first")));
  });

  it("holds the button of a dialog, with the reason", async () => {
    answers = [refuse];
    await draw(createElement(ActionDialog, { title: "Attach", open: true, onOpenChange: vi.fn(), fields: [{ key: "s", fields: [file()] }], submit: { label: "Attach it", onSubmit: vi.fn() } }));
    const button = () => [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find((one) => one.textContent?.includes("Attach it"));
    expect(button()?.getAttribute("aria-disabled")).not.toBe("true");
    await pick("fileId");
    expect(button()?.getAttribute("aria-disabled")).toBe("true");
    expect(field("fileId").textContent).toContain(HELD);
  });
});
