import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RecordFileSource } from "../record-form-file";
import { useRecordFileApi } from "../use-record-file-api";

const createFileFieldApi = vi.hoisted(() => vi.fn((_source: Record<string, unknown>) => ({})));

vi.mock("@simplix-react/ui", () => ({ createFileFieldApi }));

function Probe({ source }: { source: RecordFileSource }) {
  useRecordFileApi(source);
  return null;
}

const address = { basePath: "/api/v1/training/video", group: "video", entityId: "7", tempEntityId: "t1" };

describe("useRecordFileApi", () => {
  beforeEach(() => createFileFieldApi.mockClear());

  it("hands the source's directUpload to the file field's endpoints", () => {
    renderToStaticMarkup(createElement(Probe, { source: { ...address, directUpload: true } }));

    expect(createFileFieldApi).toHaveBeenCalledTimes(1);
    expect(createFileFieldApi.mock.calls[0][0]).toMatchObject({ ...address, directUpload: true });
  });

  it("leaves directUpload unset for a source that does not ask for it", () => {
    renderToStaticMarkup(createElement(Probe, { source: address }));

    expect(createFileFieldApi.mock.calls[0][0]).toMatchObject(address);
    expect(createFileFieldApi.mock.calls[0][0].directUpload).toBeUndefined();
  });

  it("hands the source's directDownload to the file field's endpoints", () => {
    renderToStaticMarkup(createElement(Probe, { source: { ...address, directDownload: true } }));

    expect(createFileFieldApi).toHaveBeenCalledTimes(1);
    expect(createFileFieldApi.mock.calls[0][0]).toMatchObject({ ...address, directDownload: true });
  });

  it("leaves directDownload unset for a source that does not ask for it", () => {
    renderToStaticMarkup(createElement(Probe, { source: address }));

    expect(createFileFieldApi.mock.calls[0][0].directDownload).toBeUndefined();
  });

  it("reads a stored file through the endpoints, with the reader's sign-in", () => {
    renderToStaticMarkup(createElement(Probe, { source: address }));

    expect(createFileFieldApi.mock.calls[0][0].authenticatedBlob).toBe(true);
  });

  it("reads a public file from the address of its record", () => {
    renderToStaticMarkup(createElement(Probe, { source: { ...address, publicRead: true } }));

    expect(createFileFieldApi.mock.calls[0][0].authenticatedBlob).toBe(false);
  });
});
