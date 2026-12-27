import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider, useI18nEditLanguage } from "@simplix-react/i18n/react";
import { UIProvider, configureAttachmentTransport, type AttachmentRecord, type FileFieldApi } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import features from "../locales/features/en.json";
import { RecordForm, type RecordFormProps } from "../record-form";

// The attachment endpoints are replaced by one fake the test reads the calls of.
const api = vi.hoisted(() => ({ upload: vi.fn(), list: vi.fn(), delete: vi.fn(), updateDescription: vi.fn() }));
vi.mock("../use-record-file-api", () => ({ useRecordFileApi: () => api as FileFieldApi }));

let root: Root | undefined;
let host: HTMLElement | undefined;
const stored: AttachmentRecord = { attachmentId: "f1", originalName: "guide.pdf", mimeType: "application/pdf", fileSize: 2048 } as AttachmentRecord;
const source = { basePath: "/api/v1/doc", group: "doc-file", entityId: "d1", tempEntityId: "t1" };
const accept = { maxFileSize: 10_000, mimeTypes: ["application/pdf"] };

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  configureAttachmentTransport({ fetchBlob: async () => new Blob(["x"]) });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  Object.values(api).forEach((fn) => fn.mockReset());
});

/** The language the form's multilingual fields edit in, drawn where a test can read it. */
function EditLanguage() {
  return createElement("output", { "data-edit-language": useI18nEditLanguage().selectedLanguage });
}

async function mount(onSubmit: RecordFormProps["onSubmit"]) {
  const adapter = new I18nextAdapter({
    defaultLocale: "en",
    fallbackLocale: "en",
    locales: [
      { code: "en", name: "English", englishName: "English" },
      { code: "ko", name: "한국어", englishName: "Korean" },
    ],
    resources: { en: { "console-entity-ui/features": features as Record<string, unknown> } },
  });
  await adapter.initialize();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const fields: NonNullable<RecordFormProps["sections"]>[number]["fields"] = [
    { key: "fileId", kind: "file", label: "File", value: "f1", source, accept },
    { key: "language", kind: "part", label: "Language", render: () => createElement(EditLanguage) },
  ];
  await act(async () => {
    root?.render(
      createElement(I18nProvider, {
        adapter,
        children: createElement(UIProvider, { children: createElement(RecordForm, { title: "Doc", submitLabel: "Save", sections: [{ key: "s", fields }], onSubmit }) }),
      }),
    );
    await Promise.resolve();
  });
  return host;
}

const buttonNamed = (scope: ParentNode, name: RegExp) => [...scope.querySelectorAll<HTMLButtonElement>("button")].find((b) => name.test(b.getAttribute("aria-label") ?? b.textContent ?? ""));

async function click(button: HTMLButtonElement | undefined) {
  expect(button).toBeDefined();
  await act(async () => {
    button?.click();
    await Promise.resolve();
  });
}

async function type(box: HTMLInputElement, text: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(box, text);
    box.dispatchEvent(new Event("input", { bubbles: true }));
    await Promise.resolve();
  });
}

describe("fileDescriptionFollowsTheEditLanguage", () => {
  it("switches the form's edit language with the dialog's and keeps the description of each language", async () => {
    api.list.mockResolvedValue([stored]);
    const sent = vi.fn();
    const form = await mount(sent);
    await vi.waitFor(() => expect(form.textContent).toContain("guide.pdf"));
    const editLanguage = () => form.querySelector("[data-edit-language]")?.getAttribute("data-edit-language");
    expect(editLanguage()).toBe("en");

    await click(buttonNamed(form, /edit/i));
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
    await type(dialog.querySelector("input")!, "Guide");
    await click(buttonNamed(dialog, /nextLanguage/));
    expect(editLanguage()).toBe("ko");
    await type(dialog.querySelector("input")!, "안내서");
    await click(buttonNamed(dialog, /apply/i));
    await act(async () => {
      form.querySelector<HTMLFormElement>("form")?.requestSubmit();
      await Promise.resolve();
    });

    expect(api.updateDescription).not.toHaveBeenCalled();
    expect(sent.mock.calls[0]?.[0].fileId).toEqual({ fileId: "f1", descriptionI18n: { en: "Guide", ko: "안내서" } });
  });
});
