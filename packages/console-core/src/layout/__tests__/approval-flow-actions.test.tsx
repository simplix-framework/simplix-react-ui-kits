import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TooltipProvider, UIProvider } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { ApprovalFlow, type ApprovalStep } from "../approval-flow";

function drawn(steps: readonly ApprovalStep[], orientation?: "vertical"): string {
  return renderToStaticMarkup(createElement(UIProvider, { children: createElement(TooltipProvider, { children: createElement(ApprovalFlow, { steps, orientation }) }) }));
}

const inHand = (actions: ApprovalStep["actions"]): ApprovalStep[] => [
  { key: "request", label: "Request", who: "Kim", state: "done" },
  { key: "review", label: "Review", who: "Lee", state: "now", actions },
];

describe("ApprovalFlow actions", () => {
  it("draws a blocked action disabled and says why, and leaves the others free", () => {
    const html = drawn(inHand([{ label: "Approve", onClick: () => {}, disabled: "Training not passed" }, { label: "Reject", onClick: () => {} }]), "vertical");
    expect(html).toContain('aria-description="Training not passed"');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^<]*Approve/);
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>[^<]*Reject/);
  });

  it("draws no reason for an action that can be taken", () => {
    const html = drawn(inHand([{ label: "Approve", onClick: () => {} }]), "vertical");
    expect(html).not.toContain("aria-description");
    expect(html).not.toContain('disabled=""');
  });

  it("draws the actions only on the step in hand", () => {
    const html = drawn([{ key: "request", label: "Request", who: "Kim", state: "done", actions: [{ label: "Approve", onClick: () => {} }] }], "vertical");
    expect(html).not.toContain("Approve");
  });
});
