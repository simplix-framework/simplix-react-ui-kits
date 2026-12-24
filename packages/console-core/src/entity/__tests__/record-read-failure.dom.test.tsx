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

async function draw(props: Partial<RecordReadFailureProps>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(RecordReadFailure, { title: "Edit product", words: WORDS, ...props }) }));
    await Promise.resolve();
  });
}

const button = (name: string) => [...(host?.querySelectorAll("button") ?? [])].find((one) => one.textContent?.trim() === name);

describe("readFailureNotice", () => {
  it("says what failed, and offers the retry only where the read can be run again", () => {
    const retry = vi.fn();
    expect(readFailureNotice(WORDS, retry)).toEqual({ key: "read-failed", tone: "danger", title: WORDS.readFailed, action: { label: "Try again", onClick: retry } });
    expect(readFailureNotice(WORDS)).toEqual({ key: "read-failed", tone: "danger", title: WORDS.readFailed });
  });
});

describe("a pane whose record could not be read", () => {
  it("keeps its title, says the failure and reads again when asked", async () => {
    const onRetry = vi.fn();
    await draw({ onRetry });
    expect(host?.querySelector("h4")?.textContent).toBe("Edit product");
    expect(host?.textContent).toContain(WORDS.readFailed);
    const retry = button("Try again");
    expect(retry).toBeTruthy();
    act(() => retry?.click());
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("can be closed, so the reader is not left in a pane with nothing to press", async () => {
    const onClose = vi.fn();
    await draw({ onClose, onRetry: () => {} });
    const closes = [...(host?.querySelectorAll("button") ?? [])].filter((one) => one !== button("Try again"));
    expect(closes.length).toBeGreaterThan(0);
    act(() => closes[0]?.click());
    expect(onClose).toHaveBeenCalled();
  });

  it("offers no retry of its own where it was handed no read and no query client is in reach", async () => {
    await draw({});
    expect(host?.textContent).toContain(WORDS.readFailed);
    expect(button("Try again")).toBeUndefined();
  });
});
