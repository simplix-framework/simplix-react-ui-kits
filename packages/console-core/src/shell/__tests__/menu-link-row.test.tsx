import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ConsoleMenuBranchRow, ConsoleMenuHead, ConsoleMenuInactiveRow, ConsoleMenuLinkRow, ConsoleMenuRailButton } from "../menu-tree";

const row = (current?: boolean) => renderToStaticMarkup(createElement(ConsoleMenuLinkRow, { icon: null, label: "Dashboard", href: "/", current }));

describe("ConsoleMenuLinkRow", () => {
  it("tells a screen reader the row it stands on, as the ground tells the eye", () => {
    expect(row(true)).toContain('aria-current="page"');
  });
  it("marks no other row", () => {
    expect(row(false)).not.toContain("aria-current");
    expect(row()).not.toContain("aria-current");
  });
});

describe("ConsoleMenuInactiveRow", () => {
  const inactive = (props: Record<string, unknown> = {}) => renderToStaticMarkup(createElement(ConsoleMenuInactiveRow, { icon: null, label: "Reports", "aria-description": "Not built yet", ...props }));

  it("is a tab stop that says it is disabled, so the reason is reachable without a pointer", () => {
    const out = inactive();
    expect(out).toContain('tabindex="0"');
    expect(out).toContain('aria-disabled="true"');
    expect(out).toContain('aria-description="Not built yet"');
  });

  it("lets the caller take the tab stop away", () => {
    expect(inactive({ tabIndex: -1 })).toContain('tabindex="-1"');
  });
});

describe("a menu row's count", () => {
  const link = (count?: number) => renderToStaticMarkup(createElement(ConsoleMenuLinkRow, { icon: null, label: "Requests", href: "/requests", count }));
  const drawn = (html: string) => html.includes('data-part="console-menu-count"');

  it("is drawn at the end of a row with work waiting, and says what it counts to a screen reader", () => {
    const html = link(3);
    expect(drawn(html)).toBe(true);
    expect(html).toContain('<span aria-hidden="true">3</span>');
    expect(html).toContain('class="sr-only"');
  });

  it("is not drawn at zero or with no count", () => {
    expect(drawn(link(0))).toBe(false);
    expect(drawn(link())).toBe(false);
  });

  it("stops spelling the number out past its ceiling", () => {
    expect(link(250)).toContain('<span aria-hidden="true">99+</span>');
  });

  it("stands on a folded branch for the rows under it", () => {
    const branch = (count?: number) => renderToStaticMarkup(createElement(ConsoleMenuBranchRow, { label: "Screening", open: false, onToggle: () => undefined, count }));
    expect(drawn(branch(2))).toBe(true);
    expect(drawn(branch())).toBe(false);
  });

  it("is a dot on a rail mark, which has no room for the number", () => {
    const mark = (counted?: boolean) => renderToStaticMarkup(createElement(ConsoleMenuRailButton, { active: false, label: "Screening", counted }));
    expect(mark(true)).toContain('data-part="console-menu-rail-dot"');
    expect(mark()).not.toContain('data-part="console-menu-rail-dot"');
  });
});

describe("ConsoleMenuHead", () => {
  it("names a run of rows and takes no press", () => {
    const html = renderToStaticMarkup(createElement(ConsoleMenuHead, { label: "Accounts" }));
    expect(html).toContain("Accounts");
    expect(html).not.toContain("<button");
    expect(html).not.toContain('data-part-first="true"');
    expect(renderToStaticMarkup(createElement(ConsoleMenuHead, { label: "Accounts", first: true }))).toContain('data-part-first="true"');
  });
});
