import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, configureAttachmentTransport, type AttachmentRecord, type FileFieldApi } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

// The attachment endpoints are replaced by one fake the tests read the calls of.
const api = vi.hoisted(() => ({ upload: vi.fn(), list: vi.fn(), delete: vi.fn(), updateDescription: vi.fn() }));
vi.mock("../use-record-file-api", () => ({ useRecordFileApi: () => api as FileFieldApi }));

let root: Root | undefined;
let host: HTMLElement | undefined;
const stored: AttachmentRecord = { attachmentId: "f1", originalName: "id-card.pdf", mimeType: "application/pdf", fileSize: 2048 } as AttachmentRecord;
const source = { basePath: "/api/v1/doc", group: "doc-file", entityId: "d1", tempEntityId: "t1" };
const accept = { maxFileSize: 10_000, mimeTypes: ["application/pdf"] };
/** The bytes a PNG starts with: an image field reads them before it sends the file. */
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  URL.createObjectURL = vi.fn(() => "blob:file");
  URL.revokeObjectURL = vi.fn();
  configureAttachmentTransport({ fetchBlob: async () => new Blob(["x"]) });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  Object.values(api).forEach((fn) => fn.mockReset());
});

async function mount(field: NonNullable<RecordFormProps["sections"]>[number]["fields"][number], onSubmit?: RecordFormProps["onSubmit"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Doc", submitLabel: "Save", sections: [{ key: "s", fields: [field] }], onSubmit }) }));
    await Promise.resolve();
  });
  return host;
}

async function submit(form: HTMLElement) {
  await act(async () => {
    form.querySelector<HTMLFormElement>("form")?.requestSubmit();
    await Promise.resolve();
  });
}

const buttons = (form: HTMLElement) => [...form.querySelectorAll<HTMLButtonElement>("button")];
const removeButton = (form: HTMLElement) => buttons(form).find((b) => /remove|delete/i.test(b.getAttribute("aria-label") ?? ""));

describe("fileFieldDefersStoredRemoval", () => {
  it("drops a stored file from the value without a delete request or a confirmation, and the form sends the value empty", async () => {
    api.list.mockResolvedValue([stored]);
    const sent = vi.fn();
    const form = await mount({ key: "fileId", kind: "file", label: "File", value: "f1", source, accept }, sent);
    await vi.waitFor(() => expect(form.textContent).toContain("id-card.pdf"));
    const remove = removeButton(form);
    expect(remove, buttons(form).map((b) => b.getAttribute("aria-label")).join("|")).toBeDefined();
    await act(async () => {
      remove?.click();
      await Promise.resolve();
    });
    expect(api.delete).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alertdialog"], [role="dialog"]')).toBeNull();
    expect(form.textContent).not.toContain("id-card.pdf");
    await submit(form);
    expect(sent.mock.calls[0]?.[0]).toMatchObject({ fileId: { fileId: "" } });
  });
});

describe("fileFieldHoldsDescription", () => {
  async function describe(form: HTMLElement, text: string) {
    const edit = buttons(form).find((b) => /edit/i.test(b.getAttribute("aria-label") ?? ""));
    expect(edit, buttons(form).map((b) => b.getAttribute("aria-label")).join("|")).toBeDefined();
    await act(async () => {
      edit?.click();
      await Promise.resolve();
    });
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    const box = dialog?.querySelector<HTMLInputElement>("input");
    expect(box).not.toBeNull();
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(box, text);
      box?.dispatchEvent(new Event("input", { bubbles: true }));
      await Promise.resolve();
    });
    const apply = [...(dialog?.querySelectorAll<HTMLButtonElement>("button") ?? [])].find((b) => /apply/i.test(b.textContent ?? ""));
    await act(async () => {
      apply?.click();
      await Promise.resolve();
    });
    return box;
  }

  it("sends the description with the file at the form's save and calls no description request", async () => {
    api.list.mockResolvedValue([stored]);
    const sent = vi.fn();
    const form = await mount({ key: "fileId", kind: "file", label: "File", value: "f1", source, accept }, sent);
    await vi.waitFor(() => expect(form.textContent).toContain("id-card.pdf"));

    await describe(form, "signed copy");
    await submit(form);

    expect(api.updateDescription).not.toHaveBeenCalled();
    const value = sent.mock.calls[0]?.[0].fileId as { fileId: string; descriptionI18n?: Record<string, string> };
    expect(value.fileId).toBe("f1");
    expect(Object.values(value.descriptionI18n ?? {})).toEqual(["signed copy"]);
  });

  it("sends the file alone while its description is the one the server holds", async () => {
    api.list.mockResolvedValue([{ ...stored, descriptionI18n: { en: "kept" } }]);
    const sent = vi.fn();
    const form = await mount({ key: "fileId", kind: "file", label: "File", value: "f1", source, accept }, sent);
    await vi.waitFor(() => expect(form.textContent).toContain("id-card.pdf"));

    await submit(form);

    expect(sent.mock.calls[0]?.[0]).toEqual(expect.objectContaining({ fileId: { fileId: "f1" } }));
  });

  it("holds the description of a file uploaded in this edit the same way", async () => {
    api.list.mockResolvedValue([]);
    api.upload.mockResolvedValue({ attachmentId: "n1", originalName: "new.pdf", mimeType: "application/pdf", fileSize: 10 });
    const sent = vi.fn();
    const form = await mount({ key: "fileId", kind: "file", label: "File", value: "", source: { ...source, entityId: undefined }, accept }, sent);
    const input = form.querySelector<HTMLInputElement>('input[type="file"]');
    Object.defineProperty(input, "files", { configurable: true, value: [new File(["x"], "new.pdf", { type: "application/pdf" })] });
    await act(async () => {
      input?.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 50));
    });
    await vi.waitFor(() => expect(form.textContent).toContain("new.pdf"));

    await describe(form, "fresh");
    await submit(form);

    expect(api.updateDescription).not.toHaveBeenCalled();
    const value = sent.mock.calls[0]?.[0].fileId as { fileId: string; descriptionI18n?: Record<string, string> };
    expect(value.fileId).toBe("n1");
    expect(Object.values(value.descriptionI18n ?? {})).toEqual(["fresh"]);
  });
});

describe("sealedFileDefersStoredRemoval", () => {
  const sealed = { key: "idFileId", kind: "sealedFile", label: "ID", value: "f1", source, accept } as const;

  it("drops the file the form opened with from the row and the value without a delete request or a confirmation", async () => {
    api.list.mockResolvedValue([stored]);
    const sent = vi.fn();
    const form = await mount(sealed, sent);
    await vi.waitFor(() => expect(form.textContent).toContain("id-card.pdf"));
    await act(async () => {
      form.querySelector<HTMLButtonElement>('button[aria-label^="recordForm.sealedFile.remove"]')?.click();
      await Promise.resolve();
    });
    expect(api.delete).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alertdialog"], [role="dialog"]')).toBeNull();
    expect(form.textContent).not.toContain("id-card.pdf");
    await submit(form);
    expect(sent.mock.calls[0]?.[0]).toMatchObject({ idFileId: "" });
  });

  it("sealedFileDeletesSessionUpload: deletes a file uploaded in this edit, after the confirmation", async () => {
    api.list.mockResolvedValue([]);
    api.upload.mockResolvedValue({ attachmentId: "n1", originalName: "new.pdf", mimeType: "application/pdf", fileSize: 10 });
    api.delete.mockResolvedValue(undefined);
    const form = await mount({ ...sealed, value: "" });
    await vi.waitFor(() => expect(form.querySelector('input[type="file"]')).not.toBeNull());
    const input = form.querySelector<HTMLInputElement>('input[type="file"]');
    Object.defineProperty(input, "files", { configurable: true, value: [new File(["pdf"], "new.pdf", { type: "application/pdf" })] });
    await act(async () => {
      input?.dispatchEvent(new Event("change", { bubbles: true }));
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(form.textContent).toContain("new.pdf"));
    await act(async () => {
      form.querySelector<HTMLButtonElement>('button[aria-label^="recordForm.sealedFile.remove"]')?.click();
      await Promise.resolve();
    });
    const confirm = [...document.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "recordForm.sealedFile.removeConfirm");
    expect(confirm).toBeDefined();
    await act(async () => {
      confirm?.click();
      await Promise.resolve();
    });
    expect(api.delete).toHaveBeenCalledWith("n1");
  });
});

describe("imageFieldOnlyClearsValue", () => {
  it("clears a stored image's value on the trash button and sends no delete request and shows no confirmation", async () => {
    api.list.mockResolvedValue([]);
    const sent = vi.fn();
    const form = await mount({ key: "imageId", kind: "image", label: "Picture", value: "f1", source, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } }, sent);
    await act(async () => {
      form.querySelector<HTMLButtonElement>('button[aria-label="recordForm.image.remove"]')?.click();
      await Promise.resolve();
    });
    expect(api.delete).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alertdialog"], [role="dialog"]')).toBeNull();
    await submit(form);
    expect(sent.mock.calls[0]?.[0]).toMatchObject({ imageId: "" });
  });
});

describe("imageFieldDeletesSessionUpload", () => {
  it("deletes an image uploaded in this edit after the confirmation and clears the value", async () => {
    api.upload.mockResolvedValue({ attachmentId: "n1", originalName: "new.png", mimeType: "image/png", fileSize: 10 });
    api.delete.mockResolvedValue(undefined);
    const sent = vi.fn();
    const form = await mount({ key: "imageId", kind: "image", label: "Picture", value: "", source, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } }, sent);
    const input = form.querySelector<HTMLInputElement>('input[type="file"]');
    Object.defineProperty(input, "files", { configurable: true, value: [new File([PNG], "new.png", { type: "image/png" })] });
    await act(async () => {
      input?.dispatchEvent(new Event("change", { bubbles: true }));
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(form.textContent).toContain("new.png"));
    await act(async () => {
      form.querySelector<HTMLButtonElement>('button[aria-label="recordForm.image.remove"]')?.click();
      await Promise.resolve();
    });
    expect(api.delete).not.toHaveBeenCalled();
    const confirm = [...document.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "recordForm.sealedFile.removeConfirm");
    expect(confirm).toBeDefined();
    await act(async () => {
      confirm?.click();
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(api.delete).toHaveBeenCalledWith("n1"));
    await vi.waitFor(() => expect(form.textContent).not.toContain("new.png"));
    await submit(form);
    expect(sent.mock.calls[0]?.[0]).toMatchObject({ imageId: "" });
  });
});

describe("saveHeldWhileUploading", () => {
  const pending = () => new Promise<AttachmentRecord>(() => undefined);
  const cases: ReadonlyArray<[string, Parameters<typeof mount>[0]]> = [
    ["sealedFile", { key: "k", kind: "sealedFile", label: "ID", value: "", source, accept }],
    ["image", { key: "k", kind: "image", label: "Picture", value: "", source, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } }],
  ];
  it.each(cases)("holds the save of a form while a %s upload is on its way", async (_name, field) => {
    api.list.mockResolvedValue([]);
    api.upload.mockImplementation(pending);
    const sent = vi.fn();
    const form = await mount(field, sent);
    await vi.waitFor(() => expect(form.querySelector('input[type="file"]')).not.toBeNull());
    const input = form.querySelector<HTMLInputElement>('input[type="file"]');
    const mime = field.kind === "image" ? "image/png" : "application/pdf";
    Object.defineProperty(input, "files", { configurable: true, value: [new File([mime === "image/png" ? PNG : "x"], "a.bin", { type: mime })] });
    await act(async () => {
      input?.dispatchEvent(new Event("change", { bubbles: true }));
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(api.upload).toHaveBeenCalled());
    await submit(form);
    expect(sent).not.toHaveBeenCalled();
  });

  it("holds the save of a form while a file field upload is on its way", async () => {
    api.list.mockResolvedValue([]);
    api.upload.mockImplementation(pending);
    const sent = vi.fn();
    const form = await mount({ key: "k", kind: "file", label: "File", value: "", source: { ...source, entityId: undefined }, accept }, sent);
    const input = form.querySelector<HTMLInputElement>('input[type="file"]');
    Object.defineProperty(input, "files", { configurable: true, value: [new File(["x"], "a.pdf", { type: "application/pdf" })] });
    await act(async () => {
      input?.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 50));
    });
    await vi.waitFor(() => expect(api.upload).toHaveBeenCalled());
    await submit(form);
    expect(sent).not.toHaveBeenCalled();
  });
});
