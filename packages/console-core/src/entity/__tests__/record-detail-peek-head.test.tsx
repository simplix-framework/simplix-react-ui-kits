import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it, vi } from "vitest";

import { PeekBodyContext } from "../../layout/peek-body";
import type { RecordDetailProps } from "../record-detail";

// The detail's import graph reads the browser's storage when it loads, and this suite renders on the server.
vi.hoisted(() => {
  const items = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value), removeItem: (key: string) => void items.delete(key) },
  });
});
const { RecordDetail } = await import("../record-detail");

const props: RecordDetailProps = { title: "Main hall", status: { label: "Building", tone: "neutral" }, sections: [{ key: "main", title: "Facts", fields: [{ label: "Field", value: "Value" }] }] };

function html(inPeek: boolean): string {
  return renderToStaticMarkup(createElement(UIProvider, { children: createElement(PeekBodyContext.Provider, { value: inPeek, children: createElement(RecordDetail, props) }) }));
}

describe("the head of a record read over another screen", () => {
  it("draws the name on its own page, with its status", () => {
    const out = html(false);
    expect(out).toContain("Main hall");
    expect(out).toContain("Building");
  });

  it("leaves the name to the dialog that is titled by it, and keeps the status", () => {
    const out = html(true);
    expect(out).not.toContain("Main hall");
    expect(out).toContain("Building");
  });
});
