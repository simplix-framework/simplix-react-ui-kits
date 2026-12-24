import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { UnreadableRecord, type UnreadableRecordProps } from "../unreadable-record";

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

/** An error as the HTTP client hands it back: its status is what the three answers are told apart by. */
const answered = (status: number) => Object.assign(new Error("refused"), { status });

async function draw(props: Partial<UnreadableRecordProps>) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root?.render(createElement(UIProvider, { children: createElement(UnreadableRecord, { record: "Product", error: new TypeError("offline"), ...props }) }));
    await Promise.resolve();
  });
}

const buttons = () => [...(host?.querySelectorAll("button") ?? [])];

// With no translation adapter the words are their keys, which is what tells the three answers apart here.
describe("UnreadableRecord", () => {
  it("offers to read again a read that failed, and the press reads again", async () => {
    const onRetry = vi.fn();
    await draw({ onRetry });
    expect(host?.textContent).toContain("unreadable.failedTitle");
    expect(buttons().map((one) => one.textContent)).toEqual(["unreadable.retry"]);
    act(() => buttons()[0]?.click());
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("offers nothing for a record that is not there or is out of the reader's range", async () => {
    await draw({ error: answered(404), onRetry: () => {} });
    expect(host?.textContent).toContain("unreadable.absentTitle");
    expect(buttons()).toHaveLength(0);

    act(() => root?.unmount());
    host?.remove();
    await draw({ error: answered(403), onRetry: () => {} });
    expect(host?.textContent).toContain("unreadable.deniedTitle");
    expect(buttons()).toHaveLength(0);
  });

  it("offers nothing where it was handed no way to read again", async () => {
    await draw({});
    expect(host?.textContent).toContain("unreadable.failedTitle");
    expect(buttons()).toHaveLength(0);
  });
});
