import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { RecordDetail } from "../record-detail";
import type { RecordNotice } from "../record-blocks";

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

/** The notice a generated record draws when its read failed, as `detail.hbs` writes it. */
const READ_FAILED: RecordNotice = { key: "read-failed", tone: "danger", title: "This record could not be read." };

/** A record whose read fails until `answers` is set, drawn as a generated detail draws it. */
function Record({ read, notices }: { readonly read: () => Promise<string>; readonly notices?: readonly RecordNotice[] }) {
  const { data, isError } = useQuery({ queryKey: ["record", "r-1"], queryFn: read, retry: false });
  return createElement(RecordDetail, { title: data ?? "Product", notices: notices ?? (isError ? [READ_FAILED] : []), sections: [] });
}

async function draw(node: ReactNode, client?: QueryClient) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const tree = createElement(UIProvider, { children: node });
  await act(async () => {
    root?.render(client ? createElement(QueryClientProvider, { client }, tree) : tree);
    await Promise.resolve();
  });
}

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
const buttons = () => [...(host?.querySelectorAll('[data-slot="alert-banner"] button, [role="alert"] button') ?? [])];
const noticeText = () => host?.textContent ?? "";

describe("the failed-read notice of a record", () => {
  it("offers to read again, and the press reads the failed read again", async () => {
    let answers = false;
    const read = vi.fn(async () => {
      if (!answers) throw new Error("offline");
      return "Tea";
    });
    await draw(createElement(Record, { read }), new QueryClient());
    await settle();
    // The record that was not read is told by the kit's one part for it, in the place of the notice.
    expect(noticeText()).toContain("unreadable.failedTitle");
    const retry = buttons();
    expect(retry).toHaveLength(1);
    expect(read).toHaveBeenCalledTimes(1);

    answers = true;
    await act(async () => {
      (retry[0] as HTMLButtonElement).click();
      await Promise.resolve();
    });
    await settle();
    expect(read).toHaveBeenCalledTimes(2);
    // The record answered: the notice is gone and the record is titled by its name.
    expect(noticeText()).not.toContain("unreadable");
    expect(host?.querySelector("h2")?.textContent).toBe("Tea");
  });

  it("keeps the action its screen gave it", async () => {
    const own = vi.fn();
    const read = vi.fn(async () => {
      throw new Error("offline");
    });
    await draw(createElement(Record, { read, notices: [{ ...READ_FAILED, action: { label: "Reload record", onClick: own } }] }), new QueryClient());
    await settle();
    const drawn = buttons();
    expect(noticeText()).toContain(READ_FAILED.title);
    expect(drawn.map((one) => one.textContent)).toEqual(["Reload record"]);
    act(() => (drawn[0] as HTMLButtonElement).click());
    expect(own).toHaveBeenCalledTimes(1);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("offers nothing while the only failed read is of a record that is not there or out of range", async () => {
    for (const [status, title] of [[404, "unreadable.absentTitle"], [403, "unreadable.deniedTitle"]] as const) {
      const read = vi.fn(async () => {
        throw Object.assign(new Error("refused"), { status });
      });
      await draw(createElement(Record, { read }), new QueryClient());
      await settle();
      // The notice stands, and nothing is offered: a second read answers the same.
      expect(noticeText()).toContain(title);
      expect(buttons()).toHaveLength(0);
      expect(read).toHaveBeenCalledTimes(1);
      act(() => root?.unmount());
      host?.remove();
    }
  });

  it("offers nothing where no query client is in reach, and nothing on any other notice", async () => {
    await draw(createElement(RecordDetail, { title: "Product", notices: [READ_FAILED], sections: [] }));
    expect(noticeText()).toContain(READ_FAILED.title);
    expect(buttons()).toHaveLength(0);

    act(() => root?.unmount());
    host?.remove();
    await draw(createElement(RecordDetail, { title: "Product", notices: [{ key: "locked", tone: "warning", title: "Locked." }], sections: [] }), new QueryClient());
    expect(noticeText()).toContain("Locked.");
    expect(buttons()).toHaveLength(0);
  });
});
