import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, configureAttachmentTransport } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "./record-form";
import { RecordValueView } from "./record-value";

let root: Root | undefined;
let host: HTMLElement | undefined;
const fetchBlob = vi.fn(async (_url: string) => new Blob(["picture"]));

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  URL.createObjectURL = vi.fn(() => "blob:picture");
  URL.revokeObjectURL = vi.fn();
  configureAttachmentTransport({ fetchBlob });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  fetchBlob.mockClear();
});

const sections = (value: string): RecordFormProps["sections"] => [
  {
    key: "s",
    fields: [{ key: "imageFileId", kind: "image", label: "Picture", value, source: { basePath: "/api/v1/question", group: "question-image", entityId: "q1", tempEntityId: "t1" }, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } }],
  },
];

async function mount(value: string, onSubmit?: RecordFormProps["onSubmit"]) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Question", submitLabel: "Save", sections: sections(value), onSubmit }) }));
    await Promise.resolve();
  });
  return host;
}

describe("the image field of a RecordForm", () => {
  it("draws the picture the record holds, read through the registered transport at its thumbnail address", async () => {
    const form = await mount("f1");
    await vi.waitFor(() => expect(form.querySelector("img")?.getAttribute("src")).toBe("blob:picture"));
    expect(fetchBlob).toHaveBeenCalledWith("/api/v1/question/q1/attachment/question-image/f1/thumbnail");
  });

  it("offers the picker and reads no picture where the record holds none", async () => {
    const form = await mount("");
    expect(form.querySelector("img")).toBeNull();
    expect(form.querySelector('input[type="file"]')?.getAttribute("accept")).toBe("image/png");
    expect(fetchBlob).not.toHaveBeenCalled();
  });

  it("clears the id when the picture is taken away, and sends the form without it", async () => {
    const sent = vi.fn();
    const form = await mount("f1", sent);
    await vi.waitFor(() => expect(form.querySelector("img")).not.toBeNull());
    const remove = form.querySelector('[data-part="console-attachment-thumbnail"]')?.parentElement?.querySelector<HTMLButtonElement>("button");
    act(() => remove?.click());
    expect(form.querySelector("img")).toBeNull();
    await act(async () => {
      form.querySelector<HTMLFormElement>("form")?.requestSubmit();
      await Promise.resolve();
    });
    expect(sent).toHaveBeenCalledTimes(1);
    expect(sent.mock.calls[0]?.[0]).toMatchObject({ imageFileId: "" });
  });
});

describe("a stored picture as a value", () => {
  it("is drawn small from the same address a form reads it from", async () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => {
      root?.render(createElement(UIProvider, { children: createElement(RecordValueView, { value: { image: { address: { basePath: "/api/v1/question", group: "question-image", entityId: "q1", attachmentId: "f2" }, alt: "A fire exit" } } }) }));
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(host?.querySelector("img")?.getAttribute("alt")).toBe("A fire exit"));
    expect(fetchBlob).toHaveBeenCalledWith("/api/v1/question/q1/attachment/question-image/f2/thumbnail");
  });

  it("leaves a sentence in the box where the picture cannot be read", async () => {
    fetchBlob.mockRejectedValueOnce(new Error("gone"));
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => {
      root?.render(createElement(UIProvider, { children: createElement(RecordValueView, { value: { image: { address: { basePath: "/api/v1/question", group: "question-image", entityId: "q1", attachmentId: "f3" } } } }) }));
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(host?.querySelector('[data-part="console-attachment-thumbnail-note"]')).not.toBeNull());
    expect(host?.querySelector("img")).toBeNull();
  });

  it("draws a picture the server hands an address for from that address, with no read of its own", async () => {
    fetchBlob.mockClear();
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => {
      root?.render(createElement(UIProvider, { children: createElement(RecordValueView, { value: { image: { src: "https://files.example/signature.png", alt: "Signature", size: "lg" } } }) }));
      await Promise.resolve();
    });
    const picture = host.querySelector("img");
    expect(picture?.getAttribute("src")).toBe("https://files.example/signature.png");
    expect(picture?.getAttribute("alt")).toBe("Signature");
    const box = host.querySelector('[data-part="console-attachment-thumbnail"]');
    expect(Array.from(box?.attributes ?? []).some((attribute) => attribute.value.split(" ").includes("lg"))).toBe(true);
    expect(fetchBlob).not.toHaveBeenCalled();
    // An address that no longer answers leaves the sentence in the box.
    act(() => picture?.dispatchEvent(new Event("error")));
    expect(host.querySelector('[data-part="console-attachment-thumbnail-note"]')).not.toBeNull();
    expect(host.querySelector("img")).toBeNull();
  });
});
