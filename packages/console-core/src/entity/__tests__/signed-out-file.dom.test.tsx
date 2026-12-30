import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, type FileFieldApi } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";
import { dropSignedOutRefusals } from "../submit-refusal";

/**
 * What a file field says under itself of the ended session, once the reader is signed in again over the form: the
 * sentence goes, and the file that was not sent stays to be sent again.
 */

const api = vi.hoisted(() => ({ upload: vi.fn(), list: vi.fn(), delete: vi.fn(), updateDescription: vi.fn() }));
vi.mock("../use-record-file-api", () => ({ useRecordFileApi: () => api as FileFieldApi }));

let root: Root | undefined;
let host: HTMLElement;
const ended = () => Object.assign(new Error("All refresh attempts failed"), { code: "REFRESH_FAILED" });
const broken = () => Object.assign(new Error("Broken"), { status: 500 });

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  URL.createObjectURL = () => "blob:1";
  URL.revokeObjectURL = () => undefined;
});
beforeEach(() => {
  api.upload.mockReset();
  api.list.mockReset().mockResolvedValue([]);
});
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  root = undefined;
});

const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))));
async function mount(kind: "sealedFile" | "image", stored?: boolean) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const field = { key: "fileId", kind, label: "File", value: stored ? "f1" : "", source: { basePath: "/api/v1/document", group: "file", entityId: stored ? "d1" : undefined, tempEntityId: "t1" }, accept: { maxFileSize: 1000, mimeTypes: ["application/pdf", "image/png"] } };
  const sections = [{ key: "s", fields: [field] }] as unknown as RecordFormProps["sections"];
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Document", submitLabel: "Save", sections }) })));
  await settle();
}
async function pick() {
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, "files", { configurable: true, value: [new File(["%PDF"], "front.pdf", { type: "application/pdf" })] });
  act(() => void input.dispatchEvent(new Event("change", { bubbles: true })));
  await settle();
}
const says = (key: string) => (host.textContent ?? "").includes(key);

describe.each(["sealedFile", "image"] as const)("a file the ended session kept from being sent (%s)", (kind) => {
  it("is told until the reader is signed in again, and stays to be sent", async () => {
    api.upload.mockRejectedValue(ended());
    await mount(kind);
    await pick();
    expect(says("failure.signedOut")).toBe(true);
    act(() => dropSignedOutRefusals());
    expect(says("failure.signedOut")).toBe(false);
    expect(says("front.pdf")).toBe(true);
    expect(says("recordForm.file.failed")).toBe(true);
  });

  it("is told of no session where the answer comes only after the sign-in", async () => {
    let refuse: (error: unknown) => void = () => undefined;
    api.upload.mockImplementation(() => new Promise((_resolve, reject) => (refuse = reject)));
    await mount(kind);
    await pick();
    act(() => dropSignedOutRefusals());
    refuse(ended());
    await settle();
    expect(says("failure.signedOut")).toBe(false);
    expect(says("recordForm.file.failed")).toBe(true);
  });

  it("keeps what another failure said", async () => {
    api.upload.mockRejectedValue(broken());
    await mount(kind);
    await pick();
    const said = host.textContent;
    act(() => dropSignedOutRefusals());
    expect(host.textContent).toBe(said);
  });
});

it("reads the files of a sealed field again where the ended session had refused the read", async () => {
  api.list.mockRejectedValueOnce(ended()).mockResolvedValue([{ attachmentId: "f1", originalName: "stored.pdf", mimeType: "application/pdf", fileSize: 10 }]);
  await mount("sealedFile", true);
  expect(says("failure.signedOut")).toBe(true);
  act(() => dropSignedOutRefusals());
  await settle();
  expect(says("failure.signedOut")).toBe(false);
  expect(says("stored.pdf")).toBe(true);
});
