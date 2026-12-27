import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider, configureAttachmentTransport } from "@simplix-react/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ConsoleProductProvider } from "../../identity/console-product";
import { RecordValueView, type RecordValue } from "../../entity/record-value";
import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";

const address = { basePath: "/api/v1/question", group: "image", entityId: "q1", attachmentId: "f1" };
const fetchBlob = vi.fn(async (_path: string) => new Blob(["picture"], { type: "image/png" }));

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  configureAttachmentTransport({ fetchBlob });
});
beforeEach(() => {
  let made = 0;
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:${++made}`);
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  fetchBlob.mockClear();
  vi.restoreAllMocks();
});

const settle = () => act(async () => void (await Promise.resolve()));

async function draw(value: RecordValue) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root?.render(createElement(UIProvider, { children: createElement(ConsoleProductProvider, { subjects: {}, brand: null, children: createElement(RecordValueView, { value }) }) }));
  });
  await settle();
  return host;
}

describe("a record's picture that opens", () => {
  it("is a button that reads and draws the stored file whole, titled by what the picture is", async () => {
    const drawn = await draw({ image: { address, opens: "Question image" } });
    const button = drawn.querySelector<HTMLButtonElement>('[data-slot="console-attachment-picture"]');
    expect(button?.getAttribute("aria-label")).toBe("thumbnail.enlarge");
    expect(fetchBlob.mock.calls.map(([path]) => path)).toEqual(["/api/v1/question/q1/attachment/image/f1/thumbnail"]);

    act(() => button?.click());
    await settle();
    const dialog = document.querySelector('[role="dialog"]');
    expect(fetchBlob.mock.calls.at(-1)?.[0]).toBe("/api/v1/question/q1/attachment/image/f1/download");
    expect(dialog?.querySelector("h2")?.textContent).toBe("Question image");
    expect(dialog?.querySelector("img")?.getAttribute("alt")).toBe("Question image");
  });

  it("stays a picture alone without a name to open it by", async () => {
    const drawn = await draw({ image: { address } });
    expect(drawn.querySelector("button")).toBeNull();
    expect(drawn.querySelector("img")).not.toBeNull();
  });

  it("names the picture in every language", () => {
    for (const words of [ko, en, ja]) expect(words.thumbnail.enlarge).toContain("{{name}}");
  });
});
