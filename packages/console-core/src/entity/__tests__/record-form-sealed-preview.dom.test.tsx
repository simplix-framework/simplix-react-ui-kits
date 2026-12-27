import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, configureAttachmentTransport, type FileFieldApi } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

// The attachment endpoints are replaced by one fake the tests read the calls of.
const api = vi.hoisted(() => ({ upload: vi.fn(), list: vi.fn(), delete: vi.fn(), updateDescription: vi.fn() }));
vi.mock("../use-record-file-api", () => ({ useRecordFileApi: () => api as FileFieldApi }));

const PREVIEW = "recordForm.file.preview";
const readStored = vi.fn(async () => new Blob(["stored"]));
let alive: Map<string, Blob>;
let root: Root | undefined;
let host: HTMLElement;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // The focus goes back to the button the preview was opened by, whose tooltip measures itself.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  configureAttachmentTransport({ fetchBlob: readStored });
});

beforeEach(() => {
  alive = new Map();
  let made = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    const url = `blob:${(made += 1)}`;
    alive.set(url, blob);
    return url;
  }) as typeof URL.createObjectURL;
  URL.revokeObjectURL = vi.fn((url: string) => void alive.delete(url));
  readStored.mockClear();
  api.upload.mockReset().mockImplementation(async (file: File) => ({ attachmentId: "new-1", originalName: file.name, mimeType: file.type, fileSize: file.size }));
  api.delete.mockReset().mockResolvedValue(undefined);
  api.list.mockReset().mockResolvedValue([{ attachmentId: "f1", originalName: "front.pdf", mimeType: "application/pdf", fileSize: 10 }]);
});

afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  root = undefined;
});

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

async function mount(value: string, onView?: () => void) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const field = { key: "fileId", kind: "sealedFile", label: "File", value, onView, source: { basePath: "/api/v1/document", group: "file", entityId: value ? "d1" : undefined, tempEntityId: "t1" }, accept: { maxFileSize: 1000, mimeTypes: ["application/pdf", "application/msword"] } };
  const sections = [{ key: "s", fields: [field] }] as unknown as RecordFormProps["sections"];
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Document", submitLabel: "Save", sections }) })));
  await settle();
}

const named = (name: string) => Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find((one) => (one.getAttribute("aria-label") ?? one.textContent) === name);
const press = async (name: string) => {
  act(() => named(name)!.click());
  await settle();
};
const pick = async (name: string, type = "application/pdf") => {
  const file = new File(["%PDF"], name, { type });
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  act(() => { input.dispatchEvent(new Event("change", { bubbles: true })); });
  await settle();
  return file;
};
const dialog = () => document.querySelector('[role="dialog"]');

describe("a file picked in a sealed field and not saved yet", () => {
  it("is previewed from the reader's own copy, with nothing read and nothing to save", async () => {
    await mount("");
    const file = await pick("insurance.pdf");
    expect(alive.size).toBe(0);
    await press(PREVIEW);
    expect(dialog()?.querySelector("h2")?.textContent).toBe("insurance.pdf");
    const frame = dialog()?.querySelector("iframe")?.getAttribute("src") ?? "";
    expect(alive.get(frame.replace(/#.*$/, ""))).toBe(file);
    expect(named("viewer.download")).toBeUndefined();
    expect(readStored).not.toHaveBeenCalled();
    await press("viewer.close");
    expect(dialog()).toBeNull();
    expect(alive.size).toBe(0);
  });

  it("leaves no address of the copy behind when the form closes over the preview", async () => {
    await mount("");
    await pick("insurance.pdf");
    await press(PREVIEW);
    expect(alive.size).toBe(1);
    act(() => root?.unmount());
    root = undefined;
    expect(alive.size).toBe(0);
  });

  it("is previewed where it could not be uploaded, which is when its reader asks which file it was", async () => {
    api.upload.mockRejectedValueOnce(Object.assign(new Error("not a PDF"), { status: 400 }));
    await mount("");
    await pick("insurance.pdf");
    await press(PREVIEW);
    expect(dialog()?.querySelector("iframe")).not.toBeNull();
  });

  it("offers no preview of a type no browser draws", async () => {
    await mount("");
    await pick("insurance.doc", "application/msword");
    expect(host.textContent).toContain("insurance.doc");
    expect(named(PREVIEW)).toBeUndefined();
  });
});

describe("the stored file of a sealed field", () => {
  it("opens by the screen's own way alone, before and after another was picked in its place and taken out", async () => {
    const onView = vi.fn();
    await mount("f1", onView);
    expect(named(PREVIEW)).toBeUndefined();
    await press("recordForm.sealedFile.view");
    expect(onView).toHaveBeenCalledWith("f1");

    await press("recordForm.sealedFile.remove");
    await pick("insurance.pdf");
    expect(named(PREVIEW)).toBeDefined();
    expect(named("recordForm.sealedFile.view")).toBeUndefined();

    await press("recordForm.sealedFile.remove");
    await press("recordForm.sealedFile.removeConfirm");
    await press("recordForm.file.restore");
    expect(host.textContent).toContain("front.pdf");
    expect(named(PREVIEW)).toBeUndefined();
    expect(named("recordForm.sealedFile.view")).toBeDefined();
  });
});
