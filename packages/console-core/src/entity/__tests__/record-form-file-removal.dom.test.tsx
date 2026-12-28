import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, configureAttachmentTransport, type FileFieldApi } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";

// The attachment endpoints are replaced by one fake the tests read the calls of.
const api = vi.hoisted(() => ({ upload: vi.fn(), list: vi.fn(), delete: vi.fn(), updateDescription: vi.fn() }));
vi.mock("../use-record-file-api", () => ({ useRecordFileApi: () => api as FileFieldApi }));

let root: Root | undefined;
let host: HTMLElement;
let sent = 0;
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  URL.createObjectURL = vi.fn(() => "blob:picture");
  URL.revokeObjectURL = vi.fn();
  configureAttachmentTransport({ fetchBlob: async () => new Blob(["picture"]) });
});

beforeEach(() => {
  sent = 0;
  api.upload.mockReset().mockImplementation(async (file: File) => ({ attachmentId: `new-${(sent += 1)}`, originalName: file.name, mimeType: "image/png", fileSize: 10 }));
  api.delete.mockReset().mockResolvedValue(undefined);
  api.list.mockReset().mockResolvedValue([{ attachmentId: "f1", originalName: "front.png", mimeType: "image/png", fileSize: 10 }]);
});

afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  root = undefined;
});

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
type Kind = "image" | "sealedFile" | "file";

async function mount(kind: Kind, value: string, onSubmit?: RecordFormProps["onSubmit"], tabbed = false, chosen = false) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const field = { key: "fileId", kind, label: "File", value, source: { basePath: "/api/v1/document", group: "file", entityId: value ? "d1" : undefined, tempEntityId: "t1" }, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } };
  const other = { key: "o", tab: "other", fields: [{ key: "note", kind: "text", label: "Note", value: "" }] };
  const choice = { key: "source", kind: "radio", label: "Source", value: "FILE", options: [{ value: "FILE", label: "File" }, { value: "LINK", label: "Link" }] };
  const sections = [{ key: "s", fields: chosen ? [choice, { ...field, shownWhen: { field: "source", is: ["FILE"] } }] : [field] }, ...(tabbed ? [other] : [])] as unknown as RecordFormProps["sections"];
  const tabs = tabbed ? { tabs: [{ key: "content", label: "Content" }, { key: "other", label: "Other" }] } : {};
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Document", submitLabel: "Save", sections, onSubmit, ...tabs }) })));
  await settle();
}

const controls = () => Array.from(host.querySelectorAll<HTMLButtonElement>("button"), (one) => one.getAttribute("aria-label") ?? one.textContent ?? "");
const press = async (name: string) => {
  const control = Array.from(host.querySelectorAll<HTMLButtonElement>("button")).find((one) => (one.getAttribute("aria-label") ?? one.textContent) === name);
  if (!control) throw new Error(`no control ${name} among ${controls().join(", ")}`);
  act(() => control.click());
  await settle();
};
const pick = async (name: string) => {
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, "files", { configurable: true, value: [new File([PNG], name, { type: "image/png" })] });
  act(() => { input.dispatchEvent(new Event("change", { bubbles: true })); });
  await settle();
};
const sentValue = async (onSubmit: ReturnType<typeof vi.fn>) => {
  await act(async () => { host.querySelector("form")?.requestSubmit(); });
  return onSubmit.mock.lastCall?.[0].fileId;
};
const asks = () => document.querySelector('[role="alertdialog"], [role="dialog"]') !== null;

describe.each<[Kind, string]>([["image", "recordForm.image.remove"], ["sealedFile", "recordForm.sealedFile.remove"]])("the file a saved record brought to a field of kind %s", (kind, remove) => {
  it("is said to go with the save once it is taken out, and comes back from the same line", async () => {
    const onSubmit = vi.fn();
    await mount(kind, "f1", onSubmit);
    expect(host.textContent).not.toContain("recordForm.file.held");
    await press(remove);
    expect(asks()).toBe(false);
    expect(host.textContent).toContain("recordForm.file.held");
    await press("recordForm.file.restore");
    expect(host.textContent).not.toContain("recordForm.file.held");
    expect(host.textContent).toContain("front.png");
    expect(await sentValue(onSubmit)).toBe("f1");
    expect(api.delete).not.toHaveBeenCalled();
  });

  it("is still said to go while another file stands in its place, with no way back until that one is gone", async () => {
    const onSubmit = vi.fn();
    await mount(kind, "f1", onSubmit);
    await press(remove);
    await pick("new.png");
    expect(host.textContent).toContain("recordForm.file.held");
    expect(controls()).not.toContain("recordForm.file.restore");
    expect(await sentValue(onSubmit)).toBe("new-1");
  });
});

describe.each<Kind>(["image", "sealedFile"])("a file that could not be uploaded to a field of kind %s", (kind) => {
  it("gives way to another where the server refused it, and is cleared without a question", async () => {
    api.upload.mockRejectedValueOnce(Object.assign(new Error("not a picture"), { status: 400 }));
    await mount(kind, "");
    await pick("a.png");
    expect(controls()).toContain("recordForm.file.replace");
    expect(controls()).not.toContain("recordForm.file.retry");
    await press("recordForm.file.dismiss");
    expect(asks()).toBe(false);
    expect(host.querySelector('[data-status="error"]')).toBeNull();
  });

  it("is sent again where it did not arrive", async () => {
    api.upload.mockRejectedValueOnce(new Error("Failed to fetch"));
    await mount(kind, "");
    await pick("a.png");
    expect(controls()).not.toContain("recordForm.file.replace");
    await press("recordForm.file.retry");
    expect(api.upload).toHaveBeenCalledTimes(2);
    expect(host.querySelector('[data-status="error"]')).toBeNull();
  });
});

describe.each<[Kind, string, string]>([
  ["image", "recordForm.image.remove", "recordForm.file.held"],
  ["sealedFile", "recordForm.sealedFile.remove", "recordForm.file.held"],
  ["file", "file.action.delete", "file.held.message"],
])("a stored file taken out of a field of kind %s on one tab", (kind, remove, line) => {
  it("can still be put back after a look at another tab", async () => {
    await mount(kind, "f1", undefined, true);
    const open = async (label: string) => {
      const tab = [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find((one) => one.textContent?.includes(label));
      act(() => { tab?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 })); });
      await settle();
    };
    await press(remove);
    expect(host.textContent).toContain(line);

    await open("Other");
    await open("Content");
    expect(host.textContent).toContain(line);
    expect(host.querySelector('[data-record-field="fileId"]')?.closest("[hidden]")).toBeNull();
  });
});

describe.each<[Kind, string, string]>([
  ["image", "recordForm.image.remove", "recordForm.file.held"],
  ["sealedFile", "recordForm.sealedFile.remove", "recordForm.file.held"],
  ["file", "file.action.delete", "file.held.message"],
])("a stored file taken out of a field of kind %s that another choice hides", (kind, remove, line) => {
  it("can still be put back once the choice is made back", async () => {
    await mount(kind, "f1", undefined, false, true);
    const field = () => host.querySelector('[data-record-field="fileId"]');
    const choose = async (value: string) => {
      act(() => host.querySelector<HTMLElement>(`[role="radio"][value="${value}"]`)?.click());
      await settle();
    };
    // With nothing taken out the field goes with the choice, as any other does.
    await choose("LINK");
    expect(field()).toBeNull();
    await choose("FILE");

    await press(remove);
    expect(host.textContent).toContain(line);
    await choose("LINK");
    expect(field()?.hasAttribute("hidden")).toBe(true);
    await choose("FILE");
    expect(field()?.hasAttribute("hidden")).toBe(false);
    expect(host.textContent).toContain(line);
  });
});
