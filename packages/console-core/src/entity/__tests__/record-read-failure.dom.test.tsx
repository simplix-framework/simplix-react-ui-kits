import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordReadFailure, readFailureNotice, type RecordReadFailureProps } from "../record-read-failure";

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

const WORDS = { readFailed: "This record could not be read.", retry: "Try again" };

/** An error as the HTTP client hands it back: its status is what the three answers are told apart by. */
const answered = (status: number) => Object.assign(new Error("refused"), { status });

async function draw(props: Partial<RecordReadFailureProps>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordReadFailure, { title: "Edit product", record: "Product", error: new TypeError("offline"), ...props }) }));
    await Promise.resolve();
  });
}

// With no translation adapter the kit's words are their keys.
const RETRY = "unreadable.retry";
const button = (name: string) => [...(host?.querySelectorAll("button") ?? [])].find((one) => one.textContent?.trim() === name);

describe("readFailureNotice", () => {
  it("says what failed, and offers the retry only where the read can be run again", () => {
    const retry = vi.fn();
    expect(readFailureNotice(WORDS, retry)).toEqual({ key: "read-failed", tone: "danger", title: WORDS.readFailed, action: { label: "Try again", onClick: retry } });
    expect(readFailureNotice(WORDS)).toEqual({ key: "read-failed", tone: "danger", title: WORDS.readFailed });
  });
});

describe("a pane whose record could not be read", () => {
  it("says the failure in the record's place and reads again when asked", async () => {
    const onRetry = vi.fn();
    await draw({ onRetry });
    // The answer stands where the record's name would: the sentence names the record itself.
    expect(host?.querySelector('[data-slot="empty-state"]')?.textContent).toContain("unreadable.failedTitle");
    const retry = button(RETRY);
    expect(retry).toBeTruthy();
    act(() => retry?.click());
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("can be closed, so the reader is not left in a pane with nothing to press", async () => {
    const onClose = vi.fn();
    await draw({ onClose, onRetry: () => {} });
    const closes = [...(host?.querySelectorAll("button") ?? [])].filter((one) => one !== button(RETRY));
    expect(closes.length).toBeGreaterThan(0);
    act(() => closes[0]?.click());
    expect(onClose).toHaveBeenCalled();
  });

  it("says that a record is not there, or out of the reader's range, and offers no retry for either", async () => {
    await draw({ error: answered(404), onRetry: () => {} });
    expect(host?.textContent).toContain("unreadable.absentTitle");
    expect(button(RETRY)).toBeUndefined();

    act(() => root?.unmount());
    host?.remove();
    await draw({ error: answered(403), onRetry: () => {} });
    expect(host?.textContent).toContain("unreadable.deniedTitle");
    expect(button(RETRY)).toBeUndefined();
  });
});
