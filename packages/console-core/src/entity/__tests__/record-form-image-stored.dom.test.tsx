import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, configureAttachmentTransport, type AttachmentRecord, type FileFieldApi } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm } from "../record-form";

// The attachment endpoints are replaced by one fake the tests read the calls of.
const api = vi.hoisted(() => ({ upload: vi.fn(), list: vi.fn(), delete: vi.fn(), updateDescription: vi.fn() }));
vi.mock("../use-record-file-api", () => ({ useRecordFileApi: () => api as FileFieldApi }));

let root: Root | undefined;
let host: HTMLElement | undefined;
const GATE = { attachmentId: "f1", originalName: "gate.png", mimeType: "image/png", fileSize: 2048, width: 640, height: 480 } as AttachmentRecord;
const YARD = { attachmentId: "f2", originalName: "yard.jpg", mimeType: "image/jpeg", fileSize: 4096 } as AttachmentRecord;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  URL.createObjectURL = vi.fn(() => "blob:picture");
  URL.revokeObjectURL = vi.fn();
  configureAttachmentTransport({ fetchBlob: async () => new Blob(["picture"]) });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  Object.values(api).forEach((fn) => fn.mockReset());
});

/** A form of one picture field for each held id, all of one record's group. */
async function mount(held: readonly string[], entityId = "q1") {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const fields = held.map((value, at) => ({ key: `picture${at}`, kind: "image" as const, label: `Picture ${at}`, value, source: { basePath: "/api/v1/question", group: "question-image", entityId, tempEntityId: "t1" }, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } }));
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Question", submitLabel: "Save", sections: [{ key: "s", fields }] }) }));
    await Promise.resolve();
  });
  return host;
}

describe("the picture the record brought to an image field", () => {
  it("is drawn by its name, its type, its size and its measure", async () => {
    api.list.mockResolvedValue([YARD, GATE]);
    const form = await mount(["f1"]);
    await vi.waitFor(() => expect(form.textContent).toContain("gate.png"));
    expect(form.textContent).toContain("PNG");
    expect(form.textContent).toContain("640 × 480");
    expect(form.textContent).not.toContain("recordForm.image.stored");
  });

  it("asks for the group's list once, however many fields draw from it", async () => {
    api.list.mockResolvedValue([YARD, GATE]);
    const form = await mount(["f1", "f2"]);
    await vi.waitFor(() => expect(form.textContent).toContain("yard.jpg"));
    expect(form.textContent).toContain("gate.png");
    expect(api.list).toHaveBeenCalledTimes(1);
  });

  it("stays a registered picture where the list cannot be read or does not hold it", async () => {
    api.list.mockRejectedValueOnce(new Error("down"));
    expect((await mount(["f1"])).textContent).toContain("recordForm.image.stored");
    act(() => root?.unmount());
    api.list.mockResolvedValueOnce([YARD]);
    expect((await mount(["f1"], "q2")).textContent).toContain("recordForm.image.stored");
  });

  it("asks for nothing where the field holds none, or where there is no record yet", async () => {
    await mount([""]);
    act(() => root?.unmount());
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => {
      root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Question", submitLabel: "Save", sections: [{ key: "s", fields: [{ key: "picture", kind: "image", label: "Picture", value: "f1", source: { basePath: "/api/v1/question", group: "question-image", tempEntityId: "t1" }, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } }] }] }) }));
      await Promise.resolve();
    });
    expect(api.list).not.toHaveBeenCalled();
  });
});
