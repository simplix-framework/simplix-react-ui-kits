import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { RecordValueView, type RecordValue } from "../record-value";

const html = (value: RecordValue) => renderToStaticMarkup(createElement(UIProvider, { children: createElement(RecordValueView, { value }) }));

/**
 * A boolean a product draws as a mark: a round check for true and a round cross for false, in the
 * badge's tone, the badge's words kept as the mark's accessible name.
 */
describe("a badge drawn as a mark", () => {
  it("draws a true value as a round check named by the badge's label", () => {
    const out = html({ badge: { label: "Yes", tone: "success", mark: "check" } });
    expect(out).toMatch(/<span[^>]*role="img"[^>]*aria-label="Yes"[^>]*data-slot="console-record-mark"[^>]*data-tone="success"/);
    expect(out).toContain("lucide-check");
    expect(out).not.toContain("data-slot=\"status-badge\"");
  });

  it("draws a false value as a round cross in its own tone", () => {
    const out = html({ badge: { label: "No", tone: "neutral", mark: "cross" } });
    expect(out).toMatch(/aria-label="No"[^>]*data-slot="console-record-mark"[^>]*data-tone="neutral"/);
    expect(out).toContain("lucide-x");
  });

  it("keeps the glyph itself out of the accessible tree, so the name is read once", () => {
    const out = html({ badge: { label: "Yes", tone: "success", mark: "check" } });
    expect(out).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it("draws a badge with no mark as the worded badge it was", () => {
    const out = html({ badge: { label: "Yes", tone: "success" } });
    expect(out).toContain("data-slot=\"status-badge\"");
    expect(out).not.toContain("console-record-mark");
  });
});
