import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider, configureAttachmentTransport, type AttachmentRecord } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

// The list of the file's group is replaced by one fake the test answers.
const read = vi.hoisted(() => vi.fn());
vi.mock("../attachment-facts", async (original) => ({ ...(await original<typeof import("../attachment-facts")>()), fetchAttachmentFacts: read }));

import { ConsoleProductProvider } from "../../identity/console-product";
import { RecordValueView, type RecordValue } from "../../entity/record-value";
import { attachmentFactsOf } from "../attachment-facts";
import { attachmentFileCaptionStyle, attachmentFileNameStyle, attachmentFileStyle } from "../attachment-file.style";
import { attachmentViewerTitleStyle } from "../attachment-viewer.style";
import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";

const MB = 1024 * 1024;
const address = { basePath: "/api/v1/agreement/document", group: "pledge", entityId: "d1", attachmentId: "f1" };
const file: RecordValue = { file: { address, label: "View PDF", title: "Visitor pledge" } };

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  configureAttachmentTransport({ fetchBlob: async () => new Blob(["%PDF"], { type: "application/pdf" }) });
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  read.mockReset();
});

function inProduct(children: ReactNode) {
  return createElement(UIProvider, { children: createElement(ConsoleProductProvider, { subjects: {}, brand: null, children }) });
}

async function draw(value: RecordValue, wrap: (children: ReactNode) => ReactNode = (children) => children) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(wrap(inProduct(createElement(RecordValueView, { value }))));
    await Promise.resolve();
  });
  await act(async () => {
    await Promise.resolve();
  });
  return host;
}

const facts = (scope: ParentNode) => scope.querySelector('[data-slot="console-attachment-file-facts"]');

describe("attachmentFactsOf", () => {
  const listed = [
    { attachmentId: "f0", originalName: "old.pdf", fileSize: 10 },
    { attachmentId: "f1", originalName: "pledge.pdf", fileSize: 2 * MB, descriptionI18n: { ko: "서명본" } },
  ] as AttachmentRecord[];

  it("is the stored name, the size and the description of the file the address names", () => {
    expect(attachmentFactsOf(listed, "f1")).toEqual({ name: "pledge.pdf", sizeBytes: 2 * MB, descriptionI18n: { ko: "서명본" } });
  });

  it("is nothing for a file the group does not list", () => {
    expect(attachmentFactsOf(listed, "f9")).toBeUndefined();
  });
});

describe("a stored file on a record", () => {
  it("states the file's name, its size and its description beside the button that opens it", async () => {
    read.mockResolvedValue({ name: "pledge.pdf", sizeBytes: 2 * MB, descriptionI18n: { en: "Signed copy", ko: "서명본" } });

    const drawn = await draw(file);

    expect(read).toHaveBeenCalledWith(address);
    expect(drawn.querySelector("button")?.textContent).toBe("View PDF");
    expect(facts(drawn)?.querySelector('[data-slot="console-attachment-file-name"]')?.textContent).toBe("pledge.pdf");
    expect(facts(drawn)?.querySelector('[data-slot="console-attachment-file-caption"]')?.textContent).toBe("2 MB · Signed copy");
  });

  it("describes the file in the reader's language", async () => {
    read.mockResolvedValue({ name: "pledge.pdf", sizeBytes: 2 * MB, descriptionI18n: { en: "Signed copy", ko: "서명본" } });
    const adapter = new I18nextAdapter({
      defaultLocale: "ko",
      fallbackLocale: "en",
      locales: [
        { code: "en", name: "English", englishName: "English" },
        { code: "ko", name: "한국어", englishName: "Korean" },
      ],
      resources: { ko: { "console-attachment-ui/features": ko as Record<string, unknown> } },
    });
    await adapter.initialize();

    const drawn = await draw(file, (children) => createElement(I18nProvider, { adapter, children }));

    expect(facts(drawn)?.querySelector('[data-slot="console-attachment-file-caption"]')?.textContent).toBe("2 MB · 서명본");
  });

  it("states the size alone for a file nobody described", async () => {
    read.mockResolvedValue({ name: "pledge.pdf", sizeBytes: 2 * MB });

    const drawn = await draw(file);

    expect(facts(drawn)?.querySelector('[data-slot="console-attachment-file-caption"]')?.textContent).toBe("2 MB");
  });

  it("draws the button alone when the facts cannot be read", async () => {
    read.mockRejectedValue(new Error("403"));

    const drawn = await draw(file);

    expect(drawn.querySelector("button")?.textContent).toBe("View PDF");
    expect(facts(drawn)).toBeNull();
  });

  it("reads nothing for a value that turns the facts off", async () => {
    const drawn = await draw({ file: { address, label: "View PDF", title: "Visitor pledge", facts: false } });

    expect(read).not.toHaveBeenCalled();
    expect(drawn.querySelector("button")?.textContent).toBe("View PDF");
    expect(facts(drawn)).toBeNull();
  });

  it("states the size in the viewer it opens", async () => {
    read.mockResolvedValue({ name: "pledge.pdf", sizeBytes: 2 * MB });
    const drawn = await draw(file);

    await act(async () => {
      drawn.querySelector("button")?.click();
      await Promise.resolve();
    });

    expect(document.querySelector('[data-slot="console-attachment-viewer-facts"]')?.textContent).toContain("2 MB");
  });
});

describe("the lines of a stored file", () => {
  it("keeps the name, the description and the viewer's title whole, under the button where it leaves no room", () => {
    for (const style of [attachmentFileNameStyle, attachmentFileCaptionStyle, attachmentViewerTitleStyle]) {
      expect(style.base).toContain("break-words");
      expect(style.base).not.toMatch(/truncate|line-clamp/);
    }
    expect(attachmentFileStyle.base).toContain("flex-wrap");
  });
});

describe("the words of the viewer", () => {
  it.each([
    ["en", en],
    ["ko", ko],
    ["ja", ja],
  ])("%s names the size", (_code, catalog) => {
    expect((catalog as { viewer: Record<string, string> }).viewer.size).toBeTruthy();
  });
});
