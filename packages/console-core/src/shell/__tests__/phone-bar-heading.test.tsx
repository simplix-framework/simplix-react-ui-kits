import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ConsolePhoneBar } from "../phone-shell";

const bar = (props: { title?: string; brand?: string }) => renderToStaticMarkup(createElement(ConsolePhoneBar, props));

// The page header draws no title on a phone, so the bar carries the screen's name; a bar that drew it
// as plain text left a routed page with no level-one heading at a phone's width.
describe("the phone bar", () => {
  it("draws the page title as the screen's one level-one heading, with or without a brand", () => {
    expect(bar({ title: "Revenue and cost", brand: "Mark" }).match(/<h1[^>]*>Revenue and cost<\/h1>/g)).toHaveLength(1);
    expect(bar({ title: "Revenue and cost" }).match(/<h1[^>]*>Revenue and cost<\/h1>/g)).toHaveLength(1);
  });

  it("draws no heading when the screen has no title", () => {
    expect(bar({ brand: "Mark" })).not.toContain("<h1");
  });
});

// With the menu at its head the bar carries no title (the page header draws it) and centres the
// brand; controls handed as `more` sit folded behind a 「⋮」 that grows into a column (user decision
// of 2026-12-17).
describe("the phone bar with its menu at the head", () => {
  const menuBar = () =>
    renderToStaticMarkup(
      createElement(ConsolePhoneBar, {
        brand: "Mark",
        menu: { label: "Menu", onOpen: () => undefined },
        actions: createElement("button", { type: "button" }, "Bell"),
        more: createElement("button", { type: "button" }, "Search"),
        moreLabel: "More",
      }),
    );

  it("leads with the menu button and draws no heading", () => {
    const html = menuBar();
    expect(html.indexOf('aria-label="Menu"')).toBeLessThan(html.indexOf("Mark"));
    expect(html).not.toContain("<h1");
  });

  it("keeps the folded controls in a closed column after the bell, out of reach until opened", () => {
    const html = menuBar();
    expect(html.indexOf("Bell")).toBeLessThan(html.indexOf('aria-label="More"'));
    expect(html).toContain('data-slot="console-phone-bar-more"');
    expect(html).toMatch(/data-open="false"/);
    expect(html).toMatch(/inert=""[^>]*aria-hidden="true"|aria-hidden="true"[^>]*inert=""/);
  });
});
