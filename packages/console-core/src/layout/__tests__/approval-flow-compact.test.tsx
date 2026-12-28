import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TooltipProvider, UIProvider } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { ApprovalFlow, type ApprovalStep } from "../approval-flow";

/**
 * The compact vertical chain is read in a narrow place: a step says what it decided once, beside
 * its name, and its holder and its time stand on lines of their own so neither is broken in two.
 */

const steps: ApprovalStep[] = [
  { key: "host", label: "Host", who: "Bob Williams", at: "2026-11-27 00:56", state: "done", result: "Approved" },
  { key: "security", label: "Security", who: "Tanaka Yuki", state: "wait" },
];

function drawn(compact: boolean): string {
  return renderToStaticMarkup(createElement(UIProvider, { children: createElement(TooltipProvider, { children: createElement(ApprovalFlow, { steps, orientation: "vertical", compact }) }) }));
}

const count = (html: string, text: string) => html.split(text).length - 1;

describe("the compact vertical ApprovalFlow", () => {
  it("says a step's result once, in place of the general word for its state", () => {
    const html = drawn(true);
    expect(count(html, "Approved")).toBe(1);
    expect(drawn(false)).toContain("Approved");
  });

  it("sends the state to the next line where a long name leaves it no room", () => {
    expect(drawn(true)).toMatch(/class="[^"]*flex-wrap[^"]*"[^>]*><p[^>]*>Host</);
  });

  it("keeps the general word for a step that decided nothing", () => {
    const html = drawn(true);
    const waiting = html.slice(html.indexOf("Security"));
    expect(waiting).toMatch(/<span[^>]*>[^<]+<\/span>/);
  });

  it("gives the holder and the time a line each, the time never broken", () => {
    const html = drawn(true);
    // No separator joins them: each is the whole of its own line.
    expect(html).not.toContain(" \u00b7 ");
    expect(html).toMatch(/whitespace-nowrap[^>]*>2026-11-27 00:56</);
    // The regular chain keeps them on one line, joined.
    expect(drawn(false)).toContain(" \u00b7 ");
    expect(drawn(false)).not.toMatch(/whitespace-nowrap[^>]*>2026-11-27 00:56</);
  });

  it("leaves no room under the last step", () => {
    expect(drawn(true)).toContain('data-compact="true"');
    expect(drawn(false)).not.toContain('data-compact="true"');
  });
});
