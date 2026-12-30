import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, configureAttachmentTransport } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";
import { RecordValueView } from "../record-value";

let root: Root | undefined;
let host: HTMLElement | undefined;
/** The bytes a PNG starts with: the field reads them before it sends the file. */
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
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
    const remove = form.querySelector<HTMLButtonElement>('button[aria-label="recordForm.image.remove"]');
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

describe("a file source's onStored", () => {
  it("is told once the server stored the picked picture, and not before", async () => {
    let answer: (record: { attachmentId: string }) => void = () => undefined;
    const upload = vi.fn(() => new Promise<{ attachmentId: string }>((resolve) => { answer = resolve; }));
    configureAttachmentTransport({ fetchBlob, upload: upload as never });
    const onStored = vi.fn();
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    const withCallback: RecordFormProps["sections"] = [
      { key: "s", fields: [{ key: "logo", kind: "image", label: "Logo", value: "", source: { basePath: "/api/v1/profile", group: "logo", entityId: "p1", tempEntityId: "p1", onStored }, accept: { maxFileSize: 1000, mimeTypes: ["image/png"] } }] },
    ];
    await act(async () => {
      root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Profile", submitLabel: "Save", sections: withCallback }) }));
      await Promise.resolve();
    });
    const input = host.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error("the image field drew no file input");
    Object.defineProperty(input, "files", { configurable: true, value: [new File([PNG], "logo.png", { type: "image/png" })] });
    await act(async () => {
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    expect(onStored).not.toHaveBeenCalled();
    await act(async () => {
      answer({ attachmentId: "f9" });
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(onStored).toHaveBeenCalledTimes(1));
    configureAttachmentTransport({ fetchBlob });
  });
});

describe("the rows of an image field", () => {
  async function pick(form: HTMLElement, name: string, content: BlobPart = PNG) {
    const input = form.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error("the image field drew no file input");
    Object.defineProperty(input, "files", { configurable: true, value: [new File([content], name, { type: "image/png" })] });
    await act(async () => {
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await Promise.resolve();
    });
  }
  const action = (form: HTMLElement, name: string) => form.querySelector<HTMLButtonElement>(`button[aria-label="recordForm.file.${name}"]`);

  it("offers the stored picture a preview and a download, and names every control by its action", async () => {
    const form = await mount("f1");
    expect(action(form, "preview")).not.toBeNull();
    expect(action(form, "download")).not.toBeNull();
    expect(form.querySelector('button[aria-label="recordForm.image.remove"]')).not.toBeNull();
    expect(action(form, "upload")).toBeNull();
  });

  describe("the name a stored picture is saved under, where the form holds no facts of it", () => {
    const saved: string[] = [];
    const pressDownloads = async (picture: Blob) => {
      saved.length = 0;
      const press = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
        saved.push(this.download);
      });
      configureAttachmentTransport({ fetchBlob: async () => picture });
      const form = await mount("f1");
      await act(async () => {
        action(form, "download")?.click();
        await Promise.resolve();
      });
      await act(async () => {
        action(form, "preview")?.click();
        await Promise.resolve();
      });
      const download = await vi.waitFor(() => {
        const button = [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find((one) => one.textContent === "viewer.download");
        if (!button) throw new Error("the viewer offers no download yet");
        return button;
      });
      await act(async () => download.click());
      press.mockRestore();
      configureAttachmentTransport({ fetchBlob });
      return saved;
    };

    it("is the one the server answered the bytes with, from the row and from the viewer", async () => {
      expect(await pressDownloads(new File(["picture"], "photo.jpg", { type: "image/jpeg" }))).toEqual(["photo.jpg", "photo.jpg"]);
    });

    it("is of its type and no word of the screen where the answer names none", async () => {
      expect(await pressDownloads(new Blob(["picture"], { type: "image/jpeg" }))).toEqual(["image.jpg", "image.jpg"]);
    });
  });

  it("keeps a failed upload as a row, sends it again from there, and then draws the stored picture with its facts", async () => {
    let attempts = 0;
    const upload = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("storage is down");
      return { attachmentId: "f7", originalName: "gate.png", mimeType: "image/png", fileSize: 2048, width: 1920, height: 1080 };
    });
    configureAttachmentTransport({ fetchBlob, upload: upload as never });
    const form = await mount("");
    await pick(form, "gate.png");
    await vi.waitFor(() => expect(form.querySelector('[data-slot="console-form-file-row"][data-state="failed"]')).not.toBeNull());
    expect(form.textContent).toContain("gate.png");
    expect(form.textContent).toContain("recordForm.file.failed");
    expect(form.textContent).toContain("storage is down");
    expect(action(form, "upload")).toBeNull();
    await act(async () => {
      action(form, "retry")?.click();
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(action(form, "preview")).not.toBeNull());
    expect(upload).toHaveBeenCalledTimes(2);
    expect(form.querySelector('[data-state="failed"]')).toBeNull();
    expect(form.textContent).toContain("1920 × 1080");
    act(() => action(form, "preview")?.click());
    const facts = document.querySelector('[data-slot="console-attachment-viewer-facts"]');
    expect(facts?.textContent).toContain("recordForm.file.size");
    expect(facts?.textContent).toContain("1920 × 1080");
    configureAttachmentTransport({ fetchBlob });
  });

  it("draws a picture uploaded in this edit from the picked file, and asks the thumbnail address of none", async () => {
    const upload = vi.fn(async () => ({ attachmentId: "f8", originalName: "gate.png", mimeType: "image/png", fileSize: 3 }));
    configureAttachmentTransport({ fetchBlob, upload: upload as never });
    vi.mocked(URL.createObjectURL).mockImplementation((object) => (object instanceof File ? `blob:local-${object.name}` : "blob:picture"));
    try {
      const form = await mount("");
      await pick(form, "gate.png");
      await vi.waitFor(() => expect(action(form, "preview")).not.toBeNull());

      expect(form.querySelector("img")?.getAttribute("src")).toBe("blob:local-gate.png");
      expect(fetchBlob).not.toHaveBeenCalledWith(expect.stringContaining("/thumbnail"));
    } finally {
      vi.mocked(URL.createObjectURL).mockImplementation(() => "blob:picture");
      configureAttachmentTransport({ fetchBlob });
    }
  });

  it("releases the address of a picked picture when the picture is taken away", async () => {
    const upload = vi.fn(async () => ({ attachmentId: "f8", originalName: "gate.png", mimeType: "image/png", fileSize: 3 }));
    configureAttachmentTransport({ fetchBlob, upload: upload as never });
    vi.mocked(URL.createObjectURL).mockImplementation((object) => (object instanceof File ? `blob:local-${object.name}` : "blob:picture"));
    try {
      const form = await mount("");
      await pick(form, "gate.png");
      await vi.waitFor(() => expect(form.querySelector("img")?.getAttribute("src")).toBe("blob:local-gate.png"));
      act(() => root?.unmount());
      root = undefined;

      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:local-gate.png");
    } finally {
      vi.mocked(URL.createObjectURL).mockImplementation(() => "blob:picture");
      configureAttachmentTransport({ fetchBlob });
    }
  });

  it("refuses a picked type in the field's own sentence where its rule names one", async () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    const own: RecordFormProps["sections"] = [
      { key: "s", fields: [{ key: "pic", kind: "image", label: "Picture", value: "", source: { basePath: "/api/v1/question", group: "question-image", entityId: "q1", tempEntityId: "t1" }, accept: { maxFileSize: 1000, mimeTypes: ["image/jpeg"], typeRefusal: "JPEG only" } }] },
    ];
    await act(async () => {
      root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Question", submitLabel: "Save", sections: own }) }));
      await Promise.resolve();
    });

    await pick(host, "gate.png");

    expect(host.textContent).toContain("JPEG only");
    expect(host.textContent).not.toContain("recordForm.image.wrongType");
  });

  it("refuses a file that is a picture by its name alone before it is sent, and says what it takes", async () => {
    const upload = vi.fn();
    configureAttachmentTransport({ fetchBlob, upload: upload as never });
    const form = await mount("");
    await pick(form, "not-a-picture.png", "plain text");
    await vi.waitFor(() => expect(form.textContent).toContain("recordForm.file.notPicture"));
    expect(upload).not.toHaveBeenCalled();
    expect(form.querySelector('[data-state="uploading"]')).toBeNull();
    // The row offers another file in its place, or to be cleared.
    expect(action(form, "replace")).not.toBeNull();
    expect(action(form, "dismiss")).not.toBeNull();
    configureAttachmentTransport({ fetchBlob });
  });

  it("names the file it is about to delete, one uploaded in this edit", async () => {
    const upload = vi.fn(async () => ({ attachmentId: "f8", originalName: "gate.png", mimeType: "image/png", fileSize: 3 }));
    configureAttachmentTransport({ fetchBlob, upload: upload as never });
    const form = await mount("");
    await pick(form, "gate.png");
    const remove = () => form.querySelector<HTMLButtonElement>('button[aria-label="recordForm.image.remove"]');
    await vi.waitFor(() => expect(remove()).not.toBeNull());
    act(() => remove()?.click());
    expect(document.querySelector('[role="alertdialog"], [role="dialog"]')?.textContent).toContain("recordForm.file.removeNow");
    configureAttachmentTransport({ fetchBlob });
  });

  it("stops an upload on its way and offers the picker again, with no failure drawn", async () => {
    const upload = vi.fn((_url: string, _file: File, options?: { signal?: AbortSignal }) => new Promise((_resolve, reject) => options?.signal?.addEventListener("abort", () => reject(new Error("aborted")))));
    configureAttachmentTransport({ fetchBlob, upload: upload as never });
    const form = await mount("");
    await pick(form, "gate.png");
    expect(form.querySelector('[data-slot="console-form-file-row"][data-state="uploading"]')).not.toBeNull();
    expect(form.querySelector('[role="progressbar"]')).not.toBeNull();
    await act(async () => {
      action(form, "cancel")?.click();
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(action(form, "upload")).not.toBeNull());
    expect(form.querySelector('[data-state="failed"]')).toBeNull();
    configureAttachmentTransport({ fetchBlob });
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
