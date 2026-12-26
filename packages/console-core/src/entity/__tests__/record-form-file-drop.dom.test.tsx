import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, configureAttachmentTransport, type FileFieldApi } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

// The attachment endpoints are replaced by one fake the tests read the calls of.
const api = vi.hoisted(() => ({ upload: vi.fn(), list: vi.fn(), delete: vi.fn(), updateDescription: vi.fn() }));
vi.mock("../use-record-file-api", () => ({ useRecordFileApi: () => api as FileFieldApi }));

let root: Root | undefined;
let host: HTMLElement | undefined;
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const picture = (name: string) => new File([PNG], name, { type: "image/png" });

const listed = [{ attachmentId: "f1", originalName: "front.png", mimeType: "image/png", fileSize: 10 }];

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  URL.createObjectURL = vi.fn(() => "blob:picture");
  URL.revokeObjectURL = vi.fn();
  configureAttachmentTransport({ fetchBlob: async () => new Blob(["picture"]) });
});

beforeEach(() => {
  let sent = 0;
  api.upload.mockReset().mockImplementation(async () => ({ attachmentId: `new-${(sent += 1)}`, originalName: "sent.png", mimeType: "image/png", fileSize: 10 }));
  api.delete.mockReset().mockResolvedValue(undefined);
  api.list.mockReset().mockResolvedValue(listed);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

async function mount(kind: "image" | "sealedFile", value: string, more: { readonly disabled?: boolean; readonly onSubmit?: RecordFormProps["onSubmit"] } = {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const field = { key: "fileId", kind, label: "File", value, disabled: more.disabled, source: { basePath: "/api/v1/document", group: "file", entityId: value ? "d1" : undefined, tempEntityId: "t1" }, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } };
  const sections = [{ key: "s", fields: [field] }] as unknown as RecordFormProps["sections"];
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Document", submitLabel: "Save", sections, onSubmit: more.onSubmit }) })));
  await settle();
  return host;
}

/** Drops the files on a part of the form, and answers whether the browser was kept from opening them. */
async function drop(on: Element | null, ...files: File[]): Promise<boolean> {
  if (!on) throw new Error("nothing to drop on");
  const event = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { files } });
  await act(async () => { on.dispatchEvent(event); });
  await settle();
  return event.defaultPrevented;
}
const part = (form: HTMLElement, slot: "drop" | "row") => form.querySelector(`[data-slot="console-form-file-${slot}"]`);
const names = (form: HTMLElement) => [...form.querySelectorAll('[data-slot="console-form-file-name"]')].map((one) => one.textContent);

describe.each(["image", "sealedFile"] as const)("files dropped on the %s field", (kind) => {
  it("takes the one file dropped on its ground", async () => {
    const form = await mount(kind, "");
    expect(await drop(part(form, "drop"), picture("front.png"))).toBe(true);
    expect(api.upload).toHaveBeenCalledTimes(1);
    expect(names(form)).toEqual(["sent.png"]);
  });

  it("takes none of several files and says so, where it took the first and left the others out in silence", async () => {
    const form = await mount(kind, "");
    await drop(part(form, "drop"), picture("front.png"), picture("back.png"));
    expect(api.upload).not.toHaveBeenCalled();
    expect(form.textContent).toContain("recordForm.file.oneAtATime");

    await drop(part(form, "drop"), picture("both.png"));
    expect(form.textContent).not.toContain("recordForm.file.oneAtATime");
  });

  it("puts a file dropped on the row in the place of the record's own, which the save removes", async () => {
    const sent = vi.fn();
    const form = await mount(kind, "f1", { onSubmit: sent });
    expect(await drop(part(form, "row"), picture("newer.png"))).toBe(true);
    expect(names(form)).toEqual(["sent.png"]);
    expect(api.delete).not.toHaveBeenCalled();
    await act(async () => { form.querySelector<HTMLFormElement>("form")?.requestSubmit(); });
    expect(sent.mock.calls[0]?.[0]).toMatchObject({ fileId: "new-1" });
  });

  it("deletes a file of this edit once another took its place, since no record names it", async () => {
    const form = await mount(kind, "");
    await drop(part(form, "drop"), picture("front.png"));
    await drop(part(form, "row"), picture("newer.png"));
    expect(names(form)).toEqual(["sent.png"]);
    expect(api.delete).toHaveBeenCalledTimes(1);
    expect(api.delete).toHaveBeenCalledWith("new-1");
  });

  it("keeps the file it holds where the new one could not be uploaded", async () => {
    api.upload.mockRejectedValueOnce(new Error("lost"));
    const form = await mount(kind, "f1");
    await drop(part(form, "row"), picture("newer.png"));
    expect(names(form)).toContain("front.png");
    expect(names(form)).toContain("newer.png");
    expect(api.delete).not.toHaveBeenCalled();
  });

  it("keeps the browser from opening a file dropped where the field takes none", async () => {
    const form = await mount(kind, "f1", { disabled: true });
    expect(await drop(part(form, "row"), picture("newer.png"))).toBe(true);
    expect(api.upload).not.toHaveBeenCalled();
  });
});
