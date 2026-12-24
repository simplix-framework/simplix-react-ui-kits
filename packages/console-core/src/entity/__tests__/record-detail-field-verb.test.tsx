import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it, vi } from "vitest";

import type { RecordDetailProps } from "../record-detail";

// The detail's import graph reads the browser's storage when it loads, and this suite renders on the server.
vi.hoisted(() => {
  const items = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value), removeItem: (key: string) => void items.delete(key) },
  });
});
const { RecordDetail } = await import("../record-detail");

type Fields = NonNullable<RecordDetailProps["sections"]>[number]["fields"];

/** The value part of each field of one section, as it is drawn. */
function values(fields: Fields): string[] {
  const out = renderToStaticMarkup(createElement(UIProvider, { children: createElement(RecordDetail, { title: "Record", sections: [{ key: "main", title: "Main", fields }] }) }));
  return out.split('data-slot="field-detail-value"').slice(1);
}

describe("a detail field that takes a verb", () => {
  it("draws the verb inside the field, after its value", () => {
    const [recipient, other] = values([
      { label: "Recipient", value: "ki***@example.com", verb: { label: "View original", onClick: () => {} } },
      { label: "Status", value: "Sent" },
    ]);
    expect(recipient).toContain("View original");
    expect(recipient!.indexOf("ki***@example.com")).toBeLessThan(recipient!.indexOf("View original"));
    expect(other).not.toContain("<button");
  });

  it("keeps the copy control of a field that asks for both", () => {
    const [recipient] = values([{ label: "Key", value: "plain-key", copy: true, verb: { label: "Rotate", onClick: () => {} } }]);
    expect(recipient).toContain("clipboard.copy");
    expect(recipient).toContain("Rotate");
  });
});
