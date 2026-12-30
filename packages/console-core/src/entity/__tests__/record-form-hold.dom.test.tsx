import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordForm, type RecordFormProps } from "../record-form";
import { useFieldBusy, uploadFailureText } from "../record-form-busy";

/**
 * A save the server has not answered yet: the primary button is disabled and says it is working, in
 * the kit's saving word or the one the screen gives it, instead of a dead button with its old label.
 */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const sections = [{ key: "s", title: "S", fields: [{ key: "name", kind: "text" as const, label: "Name", value: "Ada" }] }];

function mount(props: Partial<RecordFormProps>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Invite", submitLabel: "Send invite", sections, ...props }) })));
}

const submitButton = () => host?.querySelector('button[type="submit"]') as HTMLButtonElement;

describe("a RecordForm whose save is held", () => {
  it("disables the button and draws the kit's saving word in place of its label", async () => {
    let answer: (value: unknown) => void = () => undefined;
    mount({ onSubmit: () => new Promise((accept) => (answer = accept)) });
    expect(submitButton().textContent).toContain("Send invite");
    act(() => submitButton().click());
    expect(submitButton().disabled).toBe(true);
    // No catalog is loaded here, so the kit's word reads as its key.
    expect(submitButton().textContent).toContain("recordForm.saving");
    expect(submitButton().textContent).not.toContain("Send invite");
    await act(async () => answer(1));
    expect(submitButton().disabled).toBe(false);
    expect(submitButton().textContent).toContain("Send invite");
  });

  it("draws the screen's own running word when it gives one", () => {
    mount({ runningLabel: "Sending...", onSubmit: () => new Promise(() => undefined) });
    act(() => submitButton().click());
    expect(submitButton().textContent).toContain("Sending...");
  });
});

/**
 * A field that uploads a file when it is picked tells the form while the upload runs: the save
 * waits, and the line beside the button says why, since a save sent meanwhile would write the record
 * without the file.
 */
function BusyPart({ busy }: { readonly busy: boolean }) {
  useFieldBusy("evidence", busy);
  return null;
}

describe("a RecordForm with a field still uploading", () => {
  const withPart = (busy: boolean) => [
    { key: "s", title: "S", fields: [{ key: "name", kind: "text" as const, label: "Name", value: "Ada" }, { key: "evidence", kind: "part" as const, label: "Evidence", render: () => createElement(BusyPart, { busy }) }] },
  ];

  it("holds the save and says why while the field is busy, and frees it once the field is done", () => {
    const onSubmit = vi.fn();
    mount({ sections: withPart(true), onSubmit });
    expect(submitButton().disabled).toBe(true);
    expect(host?.textContent).toContain("recordForm.uploadHold");

    // The Enter key submits a form whatever its button says: the form refuses it too.
    act(() => host?.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(onSubmit).not.toHaveBeenCalled();

    act(() => root?.render(createElement(UIProvider, { children: createElement(RecordForm, { title: "Invite", submitLabel: "Send invite", sections: withPart(false), onSubmit }) })));
    expect(submitButton().disabled).toBe(false);
    expect(host?.textContent).not.toContain("recordForm.uploadHold");
  });
});

const t = (key: string) => key;

describe("uploadFailureText", () => {
  it("leads with the field's own sentence and adds what the server said when it said more", () => {
    expect(uploadFailureText(new Error("Internal server error"), "The file could not be uploaded.", t)).toBe("The file could not be uploaded. Internal server error");
    expect(uploadFailureText(new Error("容量が大きすぎます。"), "ファイルをアップロードできませんでした。", t)).toBe("ファイルをアップロードできませんでした。容量が大きすぎます。");
    expect(uploadFailureText(new Error("  "), "The file could not be uploaded.", t)).toBe("The file could not be uploaded.");
    expect(uploadFailureText(new TypeError("Failed to fetch"), "The file could not be uploaded.", t)).toBe("The file could not be uploaded. failure.unreachable");
    expect(uploadFailureText("timeout", "The file could not be uploaded.", t)).toBe("The file could not be uploaded.");
  });
});
